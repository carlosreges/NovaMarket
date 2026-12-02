const pool = require('../config/db');

// Campos permitidos en las respuestas de pedidos.
// No exponer las claves de idempotencia.
const CAMPOS_PEDIDO = `
    id,
    user_id,
    status,
    total,
    discount,
    payment_method,
    created_at AT TIME ZONE 'UTC' AS created_at,
    stock_deducted
`;

// Errores controlados de pedidos.
function errorPedido(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

const orderModel = {

    // Crear pedido desde el carrito activo.
    async create({ userId, payment_method }) {
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Bloquear operaciones simultaneas del usuario.
            await client.query(
                'SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]
            );

            // Obtener el carrito activo.
            const carritoResult = await client.query(
                `SELECT * FROM carts
                 WHERE user_id = $1
                 AND status = 'active'
                 ORDER BY created_at DESC
                 LIMIT 1
                 FOR UPDATE`, [userId]
            );

            if (carritoResult.rows.length === 0) {
                throw errorPedido(
                    'ORDER_CART_EMPTY',
                    'No hay un carrito activo.'
                );
            }

            const carrito = carritoResult.rows[0];

            // Obtener los productos reales del carrito.
            const itemsResult = await client.query(
                `SELECT product_id, quantity
                 FROM cart_items
                 WHERE cart_id = $1
                 ORDER BY product_id
                 FOR UPDATE`, [carrito.id]
            );

            if (itemsResult.rows.length === 0) {
                throw errorPedido(
                    'ORDER_CART_EMPTY',
                    'El carrito está vacío.'
                );
            }

            const itemsValidados = [];
            let totalCentavos = BigInt(0);

            // Validar precios, disponibilidad y stock.
            for (const item of itemsResult.rows) {

                const productoResult = await client.query(
                    `SELECT id, name, price, stock, is_active,
                            (price * 100)::bigint AS price_cents
                     FROM products
                     WHERE id = $1
                     FOR UPDATE`, [item.product_id]
                );

                if (productoResult.rows.length === 0) {
                    throw errorPedido(
                        'ORDER_PRODUCT_NOT_FOUND',
                        'Producto no encontrado.'
                    );
                }

                const producto = productoResult.rows[0];
                const cantidad = Number(item.quantity);

                if (!producto.is_active) {
                    throw errorPedido(
                        'ORDER_PRODUCT_INACTIVE',
                        'Producto no disponible.'
                    );
                }

                if (!Number.isInteger(cantidad) ||
                    cantidad < 1
                ) {
                    throw errorPedido(
                        'ORDER_INVALID_QUANTITY',
                        'Cantidad inválida.'
                    );
                }

                if (cantidad > producto.stock) {
                    throw errorPedido(
                        'ORDER_STOCK_INSUFFICIENT',
                        'Stock insuficiente para ' + producto.name
                    );
                }

                totalCentavos +=
                    BigInt(producto.price_cents) *
                    BigInt(cantidad);

                itemsValidados.push({
                    productId: producto.id,
                    quantity: cantidad,
                    price: producto.price
                });
            }

            // Respetar el limite DECIMAL(10,2).
            if (totalCentavos > BigInt("9999999999")) {
                throw errorPedido(
                    'ORDER_INVALID_TOTAL',
                    'El total supera el importe permitido.'
                );
            }

            const total =
                (Number(totalCentavos) / 100).toFixed(2);

            // Crear pedido con el total calculado.
            const orderResult = await client.query(
                `INSERT INTO orders (
                    user_id,
                    total,
                    status,
                    discount,
                    payment_method,
                    stock_deducted
                 )
                 VALUES ($1, $2, 'pending', $3, $4, true)
                 RETURNING ${CAMPOS_PEDIDO}`, [
                    userId,
                    total,
                    0,
                    payment_method || 'simulado'
                ]
            );

            const order = orderResult.rows[0];

            for (const item of itemsValidados) {

                // Guardar el precio historico real.
                await client.query(
                    `INSERT INTO order_items (
                        order_id,
                        product_id,
                        quantity,
                        unit_price
                     )
                     VALUES ($1, $2, $3, $4)`, [
                        order.id,
                        item.productId,
                        item.quantity,
                        item.price
                    ]
                );

                // Descontar stock.
                const resultado = await client.query(
                    `UPDATE products
                     SET stock = stock - $1,
                         updated_at = CURRENT_TIMESTAMP
                     WHERE id = $2
                     AND stock >= $1
                     RETURNING id`, [
                        item.quantity,
                        item.productId
                    ]
                );

                if (resultado.rows.length === 0) {
                    throw errorPedido(
                        'ORDER_STOCK_INSUFFICIENT',
                        'Stock insuficiente.'
                    );
                }
            }

            // Marcar carrito como convertido.
            await client.query(
                `UPDATE carts
                 SET status = 'converted',
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $1`, [carrito.id]
            );

            await client.query('COMMIT');

            return order;

        } catch (error) {

            await client.query('ROLLBACK');
            throw error;

        } finally {

            client.release();
        }
    },

    // Consultar pedido por ID.
    async getById(id, userId, isAdmin = false) {

        let query = `
            SELECT ${CAMPOS_PEDIDO}
            FROM orders
            WHERE id = $1
        `;

        const params = [id];

        // El cliente solo puede consultar sus propios pedidos.
        if (!isAdmin) {
            query += ' AND user_id = $2';
            params.push(userId);
        }

        const result = await pool.query(query, params);

        return result.rows[0] || null;
    },

    // Consultar productos de un pedido.
    async getItems(orderId) {

        const result = await pool.query(
            `SELECT oi.id,
                    oi.product_id,
                    p.name AS product_name,
                    oi.quantity,
                    oi.unit_price
             FROM order_items oi
             LEFT JOIN products p
                ON oi.product_id = p.id
             WHERE oi.order_id = $1`, [orderId]
        );

        return result.rows;
    },

    // Consultar pedidos de un usuario.
    async getAllForUser(userId) {

        const result = await pool.query(
            `SELECT ${CAMPOS_PEDIDO}
             FROM orders
             WHERE user_id = $1
             ORDER BY created_at DESC`, [userId]
        );

        return result.rows;
    },

    // Consultar todos los pedidos para administracion.
    // Incluir clientes registrados e invitados.
    async getAll() {

        const result = await pool.query(
            `SELECT o.id,
                    o.user_id,
                    o.status,
                    o.total,
                    o.discount,
                    o.payment_method,
                    o.created_at AT TIME ZONE 'UTC' AS created_at,
                    o.stock_deducted,
                    COALESCE(
                        u.name,
                        'Invitado demo'
                    ) AS user_name,
                    u.email AS user_email
             FROM orders o
             LEFT JOIN users u
                ON o.user_id = u.id
             ORDER BY o.created_at DESC`
        );

        return result.rows;
    },

    // Actualizar estado del pedido y devolver stock.
    async updateStatus(id, status) {

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const resultado = await client.query(
                `SELECT ${CAMPOS_PEDIDO}
                 FROM orders
                 WHERE id = $1
                 FOR UPDATE`, [id]
            );

            if (resultado.rows.length === 0) {

                await client.query('ROLLBACK');

                return null;
            }

            const order = resultado.rows[0];

            // Un pedido cancelado no puede modificarse.
            if (order.status === 'cancelled') {
                throw errorPedido(
                    'ORDER_ALREADY_CANCELLED',
                    'El pedido ya está cancelado.'
                );
            }

            // Un pedido completado no puede reabrirse.
            if (
                order.status === 'completed' &&
                status !== 'completed'
            ) {
                throw errorPedido(
                    'ORDER_ALREADY_COMPLETED',
                    'El pedido ya está completado.'
                );
            }

            // Devolver stock una sola vez.
            if (
                status === 'cancelled' &&
                order.stock_deducted === true
            ) {

                const items = await client.query(
                    `SELECT product_id, quantity
                     FROM order_items
                     WHERE order_id = $1
                     ORDER BY product_id`, [id]
                );

                if (items.rows.length === 0) {
                    throw errorPedido(
                        'ORDER_RESTOCK_FAILED',
                        'El pedido no contiene productos.'
                    );
                }

                for (const item of items.rows) {

                    const producto = await client.query(
                        `UPDATE products
                         SET stock = stock + $1,
                             updated_at = CURRENT_TIMESTAMP
                         WHERE id = $2
                         RETURNING id`, [
                            item.quantity,
                            item.product_id
                        ]
                    );

                    if (producto.rows.length === 0) {
                        throw errorPedido(
                            'ORDER_RESTOCK_FAILED',
                            'No se pudo devolver el stock.'
                        );
                    }
                }
            }

            const stockDeducted =
                status === 'cancelled' ?
                false :
                order.stock_deducted;

            const actualizado = await client.query(
                `UPDATE orders
                 SET status = $1,
                     stock_deducted = $3
                 WHERE id = $2
                 RETURNING ${CAMPOS_PEDIDO}`, [
                    status,
                    id,
                    stockDeducted
                ]
            );

            await client.query('COMMIT');

            return actualizado.rows[0];

        } catch (error) {

            await client.query('ROLLBACK');
            throw error;

        } finally {

            client.release();
        }
    }
};

module.exports = orderModel;