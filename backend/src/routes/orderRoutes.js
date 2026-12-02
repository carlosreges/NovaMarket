const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');

const {
    authenticateToken,
    requireAdmin
} = require('../middleware/authMiddleware');

// Crear pedido desde el carrito.
router.post(
    '/',
    authenticateToken,
    orderController.create
);

// Listar pedidos del usuario autenticado.
router.get(
    '/',
    authenticateToken,
    orderController.getMyOrders
);

// Consultar detalle de un pedido.
router.get(
    '/:id',
    authenticateToken,
    orderController.getById
);

// Actualizar estado del pedido (solo admin).
router.put(
    '/:id/status',
    authenticateToken,
    requireAdmin,
    orderController.updateStatus
);

module.exports = router;