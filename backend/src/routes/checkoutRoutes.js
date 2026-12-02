const express = require('express');
const router = express.Router();

const checkoutController = require('../controllers/checkoutController');

const { authenticateToken } = require('../middleware/authMiddleware');

// Confirmar pedido desde el carrito activo.
// Checkout simulado, sin pago real.
router.post(
    '/',
    authenticateToken,
    checkoutController.create
);

module.exports = router;