const orderModel = require('../models/orderModel');

const orderController = {

    // Crear pedido desde el carrito.
    async create(req, res) {
        try {
            const userId = req.user.id;

            const order = await orderModel.create({
                userId,
                payment_method: 'simulado'
            });

            const orderItems = await orderModel.getItems(order.id);

            return res.status(201).json({
                success: true,
                message: 'Orden creada exitosamente',
                data: {
                    order: {
                        ...order,
                        items: orderItems
                    }
                }
            });

        } catch (err) {
            const errores = {
                ORDER_CART_EMPTY: 409,
                ORDER_PRODUCT_NOT_FOUND: 404,
                ORDER_PRODUCT_INACTIVE: 409,
                ORDER_STOCK_INSUFFICIENT: 409,
                ORDER_INVALID_QUANTITY: 400,
                ORDER_INVALID_TOTAL: 400
            };

            const status = errores[err.code];

            if (status) {
                return res.status(status).json({
                    success: false,
                    message: err.message
                });
            }

            console.error('Error al crear orden:', err.message);

            return res.status(500).json({
                success: false,
                message: 'Error al crear orden'
            });
        }
    },

    // Listar pedidos del usuario autenticado.
    async getMyOrders(req, res) {
        try {
            const userId = req.user.id;
            const orders = await orderModel.getAllForUser(userId);

            return res.json({
                success: true,
                data: { orders }
            });

        } catch (err) {
            console.error('Error al obtener órdenes:', err.message);

            return res.status(500).json({
                success: false,
                message: 'Error al obtener órdenes'
            });
        }
    },

    // Consultar detalle de un pedido.
    async getById(req, res) {
        try {
            const { id } = req.params;
            const orderId = Number(id);

            if (!/^\d+$/.test(id) ||
                !Number.isInteger(orderId) ||
                orderId < 1 ||
                orderId > 2147483647
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de pedido inválido.'
                });
            }

            const isAdmin = req.user.role === 'admin';

            const order = await orderModel.getById(
                orderId,
                req.user.id,
                isAdmin
            );

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Orden no encontrada'
                });
            }

            const items = await orderModel.getItems(order.id);

            return res.json({
                success: true,
                data: {
                    order: {
                        ...order,
                        items
                    }
                }
            });

        } catch (err) {
            console.error('Error al obtener orden:', err.message);

            return res.status(500).json({
                success: false,
                message: 'Error al obtener orden'
            });
        }
    },

    // Listar todos los pedidos (solo administrador).
    async getAllOrders(req, res) {
        try {
            const orders = await orderModel.getAll();

            return res.json({
                success: true,
                data: { orders }
            });

        } catch (err) {
            console.error(
                'Error al obtener todas las órdenes:',
                err.message
            );

            return res.status(500).json({
                success: false,
                message: 'Error al obtener órdenes'
            });
        }
    },

    // Actualizar estado del pedido (solo administrador).
    async updateStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body || {};

            const orderId = Number(id);

            if (!/^\d+$/.test(id) ||
                !Number.isInteger(orderId) ||
                orderId < 1 ||
                orderId > 2147483647
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de pedido inválido.'
                });
            }

            if (!['pending', 'completed', 'cancelled'].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Estado inválido.'
                });
            }

            const order = await orderModel.updateStatus(
                orderId,
                status
            );

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Orden no encontrada.'
                });
            }

            return res.json({
                success: true,
                message: 'Estado de orden actualizado',
                data: { order }
            });

        } catch (err) {
            const errores = {
                ORDER_ALREADY_CANCELLED: 409,
                ORDER_ALREADY_COMPLETED: 409,
                ORDER_RESTOCK_FAILED: 409
            };

            const status = errores[err.code];

            if (status) {
                return res.status(status).json({
                    success: false,
                    message: err.message
                });
            }

            console.error(
                'Error al actualizar estado:',
                err.message
            );

            return res.status(500).json({
                success: false,
                message: 'Error al actualizar estado de orden'
            });
        }
    }
};

module.exports = orderController;