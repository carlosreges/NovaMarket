const orderController = require('./orderController');
const guestOrderModel = require('../models/guestOrderModel');

const checkoutController = {

    // Checkout del usuario autenticado.
    async create(req, res) {
        return orderController.create(req, res);
    },

    // Checkout simulado para invitados.
    async createGuest(req, res) {

        try {
            const {
                items,
                idempotency_key,
                payment_method
            } = req.body || {};

            if (payment_method !== 'simulado') {
                return res.status(400).json({
                    success: false,
                    message: 'Solo se permiten pagos simulados.'
                });
            }

            const resultado = await guestOrderModel.create({
                items,
                idempotency_key
            });

            return res.status(resultado.replayed ? 200 : 201).json({
                success: true,
                message: resultado.replayed ?
                    'Pedido recuperado correctamente.' :
                    'Pedido simulado creado correctamente.',
                data: {
                    order: resultado.order,
                    replayed: resultado.replayed
                }
            });

        } catch (error) {

            const errores = {
                ORDER_INVALID_KEY: 400,
                ORDER_INVALID_ITEMS: 400,
                ORDER_INVALID_QUANTITY: 400,
                ORDER_DUPLICATE_PRODUCT: 400,
                ORDER_INVALID_TOTAL: 400,
                ORDER_PRODUCT_NOT_FOUND: 404,
                ORDER_PRODUCT_INACTIVE: 409,
                ORDER_STOCK_INSUFFICIENT: 409,
                ORDER_KEY_CONFLICT: 409
            };

            const status = errores[error.code];

            if (status) {
                return res.status(status).json({
                    success: false,
                    message: error.message
                });
            }

            console.error(
                'Error en checkout invitado:',
                error.code || 'INTERNAL_ERROR'
            );

            return res.status(500).json({
                success: false,
                message: 'No se pudo confirmar el pedido.'
            });
        }
    }
};

module.exports = checkoutController;