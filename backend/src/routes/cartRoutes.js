const express = require('express');
const router = express.Router();

const {
    body,
    param,
    validationResult
} = require('express-validator');

const cartController = require('../controllers/cartController');

const {
    authenticateToken
} = require('../middleware/authMiddleware');

// Validar enteros positivos.
function enteroPositivo(value) {
    const formatoValido =
        typeof value === 'number' ||
        (
            typeof value === 'string' &&
            /^\d+$/.test(value)
        );

    const numero = Number(value);

    return (
        formatoValido &&
        Number.isInteger(numero) &&
        numero >= 1 &&
        numero <= 2147483647
    );
}

// Procesar errores de validación.
function validarSolicitud(req, res, next) {
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Revisá los datos ingresados.',
            errors: errores.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
}

// Consultar carrito.
router.get(
    '/items',
    authenticateToken,
    cartController.getItems
);

// Agregar producto.
router.post(
    '/items',
    authenticateToken, [
        body('productId')
        .custom(enteroPositivo)
        .withMessage('ID de producto inválido.'),

        body('quantity')
        .optional()
        .custom(enteroPositivo)
        .withMessage('La cantidad debe ser un entero mayor a cero.')
    ],
    validarSolicitud,
    cartController.addItem
);

// Actualizar cantidad.
router.put(
    '/items/:id',
    authenticateToken, [
        param('id')
        .custom(enteroPositivo)
        .withMessage('ID de producto inválido.'),

        body('quantity')
        .custom(enteroPositivo)
        .withMessage('La cantidad debe ser un entero mayor a cero.')
    ],
    validarSolicitud,
    cartController.updateItem
);

// Eliminar producto.
router.delete(
    '/items/:id',
    authenticateToken,
    param('id')
    .custom(enteroPositivo)
    .withMessage('ID de producto inválido.'),
    validarSolicitud,
    cartController.removeItem
);

// Abandonar carrito.
router.delete(
    '/',
    authenticateToken,
    cartController.clear
);

module.exports = router;