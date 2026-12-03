const express = require("express");
const router = express.Router();
const { rateLimit } = require("express-rate-limit");

const limitarLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Demasiados intentos de acceso. Intenta nuevamente en unos minutos."
    }
});

const limitarRegistro = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Demasiadas solicitudes de registro. Intenta nuevamente mas tarde."
    }
});

const {
    body,
    validationResult,
} = require("express-validator");

const authController = require(
    "../controllers/authController"
);

const { authenticateToken } = require(
    "../middleware/authMiddleware"
);

// Procesar errores de validación.
function validarSolicitud(req, res, next) {
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Revisá los datos ingresados.",
            errors: errores.array().map((error) => ({
                field: error.path,
                message: error.msg,
            })),
        });
    }

    next();
}

// Registro de usuarios.
router.post(
    "/register", limitarRegistro, [
        body("name")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 3, max: 100 })
        .withMessage("Ingresá un nombre válido."),

        body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage("Ingresá un email válido.")
        .bail()
        .isLength({ max: 255 }),

        body("password")
        .isString()
        .bail()
        .isLength({ min: 6 })
        .withMessage(
            "La contraseña debe tener al menos 6 caracteres."
        )
        .bail()
        .custom((value) => {
            if (Buffer.byteLength(value, "utf8") > 72) {
                throw new Error("La contraseña es demasiado larga.");
            }

            return true;
        }),

        body("gender")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 20 })
        .withMessage("Seleccioná el género."),

        body("birth_date")
        .isString()
        .bail()
        .matches(/^\d{4}-\d{2}-\d{2}$/)
        .withMessage("Ingresá una fecha de nacimiento válida.")
        .bail()
        .isISO8601({ strict: true })
        .withMessage("La fecha de nacimiento no es válida."),

        body("province")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage("Seleccioná la provincia."),
    ],
    validarSolicitud,
    authController.register
);

// Inicio de sesión.
router.post(
    "/login", limitarLogin, [
        body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage("Email inválido."),

        body("password")
        .isString()
        .bail()
        .notEmpty()
        .withMessage("La contraseña es requerida."),
    ],
    validarSolicitud,
    authController.login
);

// Usuario autenticado.
router.get(
    "/me",
    authenticateToken,
    authController.me
);

// Cierre de sesión.
router.post(
    "/logout",
    authenticateToken,
    authController.logout
);

module.exports = router;