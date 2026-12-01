const cartModel = require('../models/cartModel');

// Manejar errores conocidos del carrito.
function responderErrorCarrito(res, err, mensaje) {
    const errores = {
        CART_PRODUCT_NOT_FOUND: {
            status: 404,
            message: 'Producto no encontrado.'
        },
        CART_PRODUCT_INACTIVE: {
            status: 409,
            message: 'El producto no está disponible.'
        },
        CART_STOCK_INSUFFICIENT: {
            status: 409,
            message: 'Stock insuficiente para la cantidad solicitada.'
        },
        CART_NOT_ACTIVE: {
            status: 409,
            message: 'El carrito ya no está activo.'
        }
    };

    const error = errores[err.code];

    if (error) {
        return res.status(error.status).json({
            success: false,
            message: error.message
        });
    }

    console.error(mensaje, err.message);

    return res.status(500).json({
        success: false,
        message: mensaje
    });
}

const cartController = {

    // Consultar carrito del usuario autenticado.
    async getItems(req, res) {
        try {
            const userId = req.user.id;

            const { cart, items } =
            await cartModel.getItems(userId);

            const total = items.reduce(
                (sum, item) =>
                sum + Number(item.price) * item.quantity,
                0
            );

            res.json({
                success: true,
                data: { cart, items, total }
            });

        } catch (err) {
            return responderErrorCarrito(
                res, err, 'Error al obtener carrito'
            );
        }
    },

    // Agregar producto al carrito.
    async addItem(req, res) {
        try {
            const userId = req.user.id;
            const { productId, quantity } = req.body;

            const item = await cartModel.addItem({
                userId,
                productId: Number(productId),
                quantity: Number(quantity === undefined ? 1 : quantity)
            });

            res.status(201).json({
                success: true,
                message: 'Producto agregado al carrito',
                data: { item }
            });

        } catch (err) {
            return responderErrorCarrito(
                res, err, 'Error al agregar al carrito'
            );
        }
    },

    // Actualizar cantidad.
    async updateItem(req, res) {
        try {
            const userId = req.user.id;
            const productId = Number(req.params.id);
            const quantity = Number(req.body.quantity);

            const cart =
                await cartModel.getOrCreateActiveCart(userId);

            const item = await cartModel.updateItem(
                cart.id,
                productId,
                quantity
            );

            if (!item) {
                return res.status(404).json({
                    success: false,
                    message: 'Ítem no encontrado en el carrito'
                });
            }

            res.json({
                success: true,
                message: 'Carrito actualizado',
                data: { item }
            });

        } catch (err) {
            return responderErrorCarrito(
                res, err, 'Error al actualizar carrito'
            );
        }
    },

    // Eliminar producto del carrito.
    async removeItem(req, res) {
        try {
            const userId = req.user.id;
            const productId = Number(req.params.id);

            const cart =
                await cartModel.getOrCreateActiveCart(userId);

            const item = await cartModel.removeItem(
                cart.id,
                productId
            );

            if (!item) {
                return res.status(404).json({
                    success: false,
                    message: 'Ítem no encontrado en el carrito'
                });
            }

            res.json({
                success: true,
                message: 'Ítem eliminado del carrito'
            });

        } catch (err) {
            return responderErrorCarrito(
                res, err, 'Error al eliminar del carrito'
            );
        }
    },

    // Marcar carrito como abandonado.
    async clear(req, res) {
        try {
            const userId = req.user.id;

            const cart =
                await cartModel.getOrCreateActiveCart(userId);

            await cartModel.updateStatus(
                cart.id,
                'abandoned'
            );

            res.json({
                success: true,
                message: 'Carrito marcado como abandonado'
            });

        } catch (err) {
            return responderErrorCarrito(
                res, err, 'Error al abandonar carrito'
            );
        }
    }
};

module.exports = cartController;