const pool = require('../config/db');
const { createHash } = require('node:crypto');

function errorPedido(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

const CAMPOS_PEDIDO = `
    id, user_id, status, total, discount,
    payment_method, created_at AT TIME ZONE 'UTC' AS created_at, stock_deducted
`;

const guestOrderModel = {

    async create({ items, idempotency_key }) {

        // Validar clave de idempotencia UUID v4.
        const formatoUUID =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        if (
            typeof idempotency_key !== 'string' ||
            !formatoUUID.test(idempotency_key)
        ) {
            throw errorPedido(
                'ORDER_INVALID_KEY',
                'Clave de solicitud inválida.'
            );
        }

        const clave = idempotency_key.toLowerCase();

        // Limitar tamaño del carrito.
        if (!Array.isArray(items) ||
            items.length === 0 ||
            items.length > 50
        ) {
            throw errorPedido(
                'ORDER_INVALID_ITEMS',
                'El carrito debe contener entre 1 y 50 productos.'
            );
        }

        const productosUnicos = new Set();

        const itemsNormalizados = items.map(item => {

            if (!item ||
                !Number.isInteger(item.product_id) ||
                item.product_id < 1 ||
                item.product_id > 2147483647 ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 100
            ) {
                throw errorPedido(
                    'ORDER_INVALID_QUANTITY',
                    'Producto o cantidad inválida.'
                );
            }

            if (productosUnicos.has(item.product_id)) {
                throw errorPedido(
                    'ORDER_DUPLICATE_PRODUCT',
                    'Hay productos repetidos en el carrito.'
                );
            }

            productosUnicos.add(item.product_id);

            return {
                product_id: item.product_id,
                quantity: item.quantity
            };
        });

        // Mantener un orden consistente de bloqueos.
        itemsNormalizados.sort(
            (a, b) => a.product_id - b.product_id
        );

        // Identificar el contenido de la solicitud.
        const requestHash = createHash('sha256')
            .update(JSON.stringify(itemsNormalizados))
            .digest('hex');

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Serializar solicitudes con la misma clave.
            await client.query(
                `SELECT pg_advisory_xact_lock(
                    hashtextextended($1::text, 0)
                )`, ['guest-checkout:' + clave]
            );

            const existente = await client.query(
                `SELECT ${CAMPOS_PEDIDO}, request_hash
                 FROM orders
                 WHERE idempotency_key = $1
                 AND user_id IS NULL
                 FOR UPDATE`, [clave]
            );

            let order;
            let replayed = false;

            if (existente.rows.length > 0) {

                const anterior = existente.rows[0];

                if (anterior.request_hash !== requestHash) {
                    throw errorPedido(
                        'ORDER_KEY_CONFLICT',
                        'La clave ya fue utilizada con otros productos.'
                    );
                }

                const { request_hash, ...pedido } = anterior;

                order = pedido;
                replayed = true;

            } else {

                const itemsValidados = [];
                let totalCentavos = BigInt(0);

                for (const item of itemsNormalizados) {

                    const resultado = await client.query(
                        `SELECT id, name, price, stock,
                                is_active,
                                (price * 100)::bigint AS price_cents
                         FROM products
                         WHERE id = $1
                         FOR UPDATE`, [item.product_id]
                    );

                    const producto = resultado.rows[0];

                    if (!producto) {
                        throw errorPedido(
                            'ORDER_PRODUCT_NOT_FOUND',
                            'Producto no encontrado.'
                        );
                    }

                    if (!producto.is_active) {
                        throw errorPedido(
                            'ORDER_PRODUCT_INACTIVE',
                            'Producto no disponible.'
                        );
                    }

                    if (item.quantity > producto.stock) {
                        throw errorPedido(
                            'ORDER_STOCK_INSUFFICIENT',
                            'Stock insuficiente para ' + producto.name
                        );
                    }

                    totalCentavos +=
                        BigInt(producto.price_cents) *
                        BigInt(item.quantity);

                    itemsValidados.push({
                        product_id: producto.id,
                        quantity: item.quantity,
                        price: producto.price
                    });
                }

                if (totalCentavos > BigInt("9999999999")) {
                    throw errorPedido(
                        'ORDER_INVALID_TOTAL',
                        'El total supera el importe permitido.'
                    );
                }

                const total =
                    (Number(totalCentavos) / 100).toFixed(2);

                // Crear pedido sin usuario registrado.
                const resultadoPedido = await client.query(
                    `INSERT INTO orders (
                        user_id,
                        total,
                        status,
                        discount,
                        payment_method,
                        stock_deducted,
                        idempotency_key,
                        request_hash
                    )
                    VALUES (
                        NULL, $1, 'pending', 0,
                        'simulado', true, $2, $3
                    )
                    RETURNING ${CAMPOS_PEDIDO}`, [total, clave, requestHash]
                );

                order = resultadoPedido.rows[0];

                for (const item of itemsValidados) {

                    await client.query(
                        `INSERT INTO order_items (
                            order_id,
                            product_id,
                            quantity,
                            unit_price
                        )
                        VALUES ($1, $2, $3, $4)`, [
                            order.id,
                            item.product_id,
                            item.quantity,
                            item.price
                        ]
                    );

                    const stock = await client.query(
                        `UPDATE products
                         SET stock = stock - $1,
                             updated_at = CURRENT_TIMESTAMP
                         WHERE id = $2
                         AND stock >= $1
                         RETURNING id`, [item.quantity, item.product_id]
                    );

                    if (stock.rows.length === 0) {
                        throw errorPedido(
                            'ORDER_STOCK_INSUFFICIENT',
                            'Stock insuficiente.'
                        );
                    }
                }
            }

            const detalle = await client.query(
                `SELECT oi.id,
                        oi.product_id,
                        p.name AS product_name,
                        oi.quantity,
                        oi.unit_price
                 FROM order_items oi
                 LEFT JOIN products p
                    ON oi.product_id = p.id
                 WHERE oi.order_id = $1
                 ORDER BY oi.product_id`, [order.id]
            );

            await client.query('COMMIT');

            return {
                order: {
                    ...order,
                    items: detalle.rows
                },
                replayed
            };

        } catch (error) {

            await client.query('ROLLBACK');
            throw error;

        } finally {

            client.release();
        }
    }
};

module.exports = guestOrderModel;