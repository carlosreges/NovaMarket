const pool = require('../config/db');

// Crear errores controlados.
function errorCarrito(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

// Ejecutar operaciones dentro de una transacción.
async function transaccion(operacion) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const resultado = await operacion(client);

        await client.query('COMMIT');

        return resultado;

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;

    } finally {
        client.release();
    }
}

// Obtener o crear carrito evitando solicitudes simultáneas.
async function obtenerCarritoActivo(client, userId) {

    await client.query(
        'SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]
    );

    const result = await client.query(
        `SELECT * FROM carts
         WHERE user_id = $1 AND status = 'active'
         ORDER BY created_at DESC
         LIMIT 1
         FOR UPDATE`, [userId]
    );

    if (result.rows.length > 0) {
        return result.rows[0];
    }

    const nuevo = await client.query(
        `INSERT INTO carts (user_id, status)
         VALUES ($1, 'active')
         RETURNING *`, [userId]
    );

    return nuevo.rows[0];
}

// Verificar que el carrito siga activo.
async function verificarCarritoActivo(client, cartId) {
    const result = await client.query(
        `SELECT id FROM carts
         WHERE id = $1 AND status = 'active'
         FOR UPDATE`, [cartId]
    );

    if (result.rows.length === 0) {
        throw errorCarrito(
            'CART_NOT_ACTIVE',
            'El carrito ya no está activo.'
        );
    }
}

// Verificar existencia, disponibilidad y stock.
async function verificarProducto(client, productId, cantidad) {
    const result = await client.query(
        `SELECT id, stock, is_active
         FROM products
         WHERE id = $1
         FOR UPDATE`, [productId]
    );

    if (result.rows.length === 0) {
        throw errorCarrito(
            'CART_PRODUCT_NOT_FOUND',
            'Producto no encontrado.'
        );
    }

    const producto = result.rows[0];

    if (!producto.is_active) {
        throw errorCarrito(
            'CART_PRODUCT_INACTIVE',
            'Producto no disponible.'
        );
    }

    if (cantidad > Number(producto.stock)) {
        throw errorCarrito(
            'CART_STOCK_INSUFFICIENT',
            'Stock insuficiente.'
        );
    }

    return producto;
}

// Actualizar fecha del carrito.
async function actualizarFecha(client, cartId) {
    await client.query(
        `UPDATE carts
         SET updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`, [cartId]
    );
}

const cartModel = {

    // Obtener o crear carrito activo.
    async getOrCreateActiveCart(userId) {
        return transaccion(async client => {
            return obtenerCarritoActivo(client, userId);
        });
    },

    // Consultar productos del carrito.
    async getItems(userId) {
        return transaccion(async client => {
            const cart = await obtenerCarritoActivo(
                client,
                userId
            );

            const result = await client.query(
                `SELECT
                    ci.id,
                    ci.product_id,
                    p.name AS product_name,
                    p.code AS product_code,
                    p.image_url,
                    p.price,
                    p.stock,
                    ci.quantity
                 FROM cart_items ci
                 JOIN products p ON ci.product_id = p.id
                 WHERE ci.cart_id = $1
                 ORDER BY ci.id ASC`, [cart.id]
            );

            return {
                cart,
                items: result.rows
            };
        });
    },

    // Agregar producto controlando el stock acumulado.
    async addItem({ userId, productId, quantity = 1 }) {
        return transaccion(async client => {

            const cart = await obtenerCarritoActivo(
                client,
                userId
            );

            const existing = await client.query(
                `SELECT * FROM cart_items
                 WHERE cart_id = $1 AND product_id = $2
                 FOR UPDATE`, [cart.id, productId]
            );

            const cantidadActual = existing.rows.length > 0 ?
                Number(existing.rows[0].quantity) :
                0;

            const cantidadTotal =
                cantidadActual + Number(quantity);

            await verificarProducto(
                client,
                productId,
                cantidadTotal
            );

            let result;

            if (existing.rows.length > 0) {
                result = await client.query(
                    `UPDATE cart_items
                     SET quantity = $1
                     WHERE cart_id = $2 AND product_id = $3
                     RETURNING *`, [cantidadTotal, cart.id, productId]
                );

            } else {
                result = await client.query(
                    `INSERT INTO cart_items
                     (cart_id, product_id, quantity)
                     VALUES ($1, $2, $3)
                     RETURNING *`, [cart.id, productId, quantity]
                );
            }

            await actualizarFecha(client, cart.id);

            return result.rows[0];
        });
    },

    // Actualizar cantidad controlando el stock.
    async updateItem(cartId, productId, quantity) {
        return transaccion(async client => {

            await verificarCarritoActivo(client, cartId);

            const existing = await client.query(
                `SELECT id FROM cart_items
                 WHERE cart_id = $1 AND product_id = $2
                 FOR UPDATE`, [cartId, productId]
            );

            if (existing.rows.length === 0) {
                return null;
            }

            await verificarProducto(
                client,
                productId,
                Number(quantity)
            );

            const result = await client.query(
                `UPDATE cart_items
                 SET quantity = $1
                 WHERE cart_id = $2 AND product_id = $3
                 RETURNING *`, [quantity, cartId, productId]
            );

            await actualizarFecha(client, cartId);

            return result.rows[0];
        });
    },

    // Eliminar producto.
    async removeItem(cartId, productId) {
        return transaccion(async client => {

            await verificarCarritoActivo(client, cartId);

            const result = await client.query(
                `DELETE FROM cart_items
                 WHERE cart_id = $1 AND product_id = $2
                 RETURNING *`, [cartId, productId]
            );

            if (result.rows.length > 0) {
                await actualizarFecha(client, cartId);
            }

            return result.rows[0] || null;
        });
    },

    // Marcar carrito como abandonado o convertido.
    async updateStatus(cartId, status) {
        return transaccion(async client => {

            await verificarCarritoActivo(client, cartId);

            const result = await client.query(
                `UPDATE carts
                 SET status = $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2
                 RETURNING *`, [status, cartId]
            );

            return result.rows[0] || null;
        });
    },

    // Obtener carrito por ID.
    async getById(cartId) {
        const result = await pool.query(
            `SELECT * FROM carts WHERE id = $1`, [cartId]
        );

        return result.rows[0] || null;
    },

    // Obtener carritos para analytics.
    async getAllWithStatus() {
        const result = await pool.query(
            `SELECT c.*,
                    u.name AS user_name,
                    u.email AS user_email
             FROM carts c
             JOIN users u ON c.user_id = u.id
             ORDER BY c.updated_at DESC`
        );

        return result.rows;
    }
};

module.exports = cartModel;