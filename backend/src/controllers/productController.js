const productModel = require('../models/productModel');

const MAX_ID = 2147483647;
const MAX_PRICE = 99999999.99;

function errorValidacion(message) {
    const error = new Error(message);
    error.code = 'VALIDATION_ERROR';
    throw error;
}

function enteroValido(value, min = 1) {
    if (
        typeof value !== 'number' &&
        typeof value !== 'string'
    ) {
        return false;
    }

    return /^\d+$/.test(String(value)) &&
        Number.isInteger(Number(value)) &&
        Number(value) >= min &&
        Number(value) <= MAX_ID;
}

function validarPrecio(value, campo) {
    if (
        typeof value !== 'number' &&
        typeof value !== 'string'
    ) {
        errorValidacion(campo + ' inválido.');
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(value)) ||
        Number(value) > MAX_PRICE
    ) {
        errorValidacion(campo + ' inválido.');
    }

    return Number(value);
}

function validarTexto(value, campo, maximo) {
    if (typeof value !== 'string') {
        errorValidacion(campo + ' inválido.');
    }

    const texto = value.trim();

    if (texto.length > maximo) {
        errorValidacion(campo + ' demasiado largo.');
    }

    return texto;
}

function validarProducto(datos, creacion = false) {
    if (!datos ||
        typeof datos !== 'object' ||
        Array.isArray(datos)
    ) {
        errorValidacion('Datos del producto inválidos.');
    }

    const permitidos = [
        'name',
        'description',
        'price',
        'stock',
        'category_id',
        'image_url',
        'color',
        'brand',
        'code',
        'regular_price'
    ];

    if (!creacion) {
        permitidos.push('is_active');
    }

    const producto = {};

    for (const [campo, valor] of Object.entries(datos)) {
        if (!permitidos.includes(campo)) {
            errorValidacion('Campo no permitido: ' + campo);
        }

        switch (campo) {
            case 'name':
                producto.name = validarTexto(valor, 'Nombre', 200);

                if (!producto.name) {
                    errorValidacion('El nombre es requerido.');
                }
                break;

            case 'price':
                producto.price = validarPrecio(valor, 'Precio');
                break;

            case 'regular_price':
                producto.regular_price = valor === null ?
                    null :
                    validarPrecio(valor, 'Precio regular');
                break;

            case 'stock':
                if (!enteroValido(valor, 0)) {
                    errorValidacion('Stock inválido.');
                }

                producto.stock = Number(valor);
                break;

            case 'category_id':
                if (valor === null) {
                    producto.category_id = null;
                } else {
                    if (!enteroValido(valor)) {
                        errorValidacion('Categoría inválida.');
                    }

                    producto.category_id = Number(valor);
                }
                break;

            case 'code':
                producto.code = valor === null ?
                    null :
                    validarTexto(valor, 'Código', 30);

                if (producto.code === '') {
                    errorValidacion('El código no puede estar vacío.');
                }
                break;

            case 'brand':
                producto.brand = valor === null ?
                    null :
                    validarTexto(valor, 'Marca', 100);
                break;

            case 'color':
                producto.color = valor === null ?
                    null :
                    validarTexto(valor, 'Color', 50);
                break;

            case 'image_url':
                producto.image_url = valor === null ?
                    null :
                    validarTexto(valor, 'Imagen', 500);
                break;

            case 'description':
                if (valor !== null && typeof valor !== 'string') {
                    errorValidacion('Descripción inválida.');
                }

                producto.description = valor;
                break;

            case 'is_active':
                if (typeof valor !== 'boolean') {
                    errorValidacion('Estado del producto inválido.');
                }

                producto.is_active = valor;
                break;
        }
    }

    if (creacion) {
        if (!producto.name ||
            producto.price === undefined ||
            producto.stock === undefined
        ) {
            errorValidacion(
                'Nombre, precio y stock son requeridos.'
            );
        }
    } else if (Object.keys(producto).length === 0) {
        errorValidacion('No hay campos para actualizar.');
    }

    return producto;
}

function manejarError(res, error, mensaje) {
    if (error.code === 'VALIDATION_ERROR') {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    if (error.code === '23505') {
        return res.status(409).json({
            success: false,
            message: 'El código del producto ya existe.'
        });
    }

    if (error.code === '23503') {
        return res.status(400).json({
            success: false,
            message: 'La categoría indicada no existe.'
        });
    }
    if (
        error.code === '23514' &&
        error.constraint === 'chk_products_regular_price'
    ) {
        return res.status(400).json({
            success: false,
            message: 'El precio regular debe ser mayor o igual al precio de venta.'
        });
    }
    if (['23514', '22003', '22001'].includes(error.code)) {
        return res.status(400).json({
            success: false,
            message: 'Los datos del producto no son válidos.'
        });
    }

    console.error(mensaje, error.message);

    return res.status(500).json({
        success: false,
        message: mensaje
    });
}

const productController = {

    // Listar productos activos e inactivos.
    async getAllAdmin(req, res) {
        try {
            const products = await productModel.getAll({
                isActive: false
            });

            return res.json({
                success: true,
                data: { products }
            });

        } catch (err) {
            return manejarError(
                res,
                err,
                'Error al obtener productos administrativos'
            );
        }
    },
    // Listar productos activos.
    async getAll(req, res) {
        try {
            const { category } = req.query;

            if (
                category !== undefined &&
                !enteroValido(category)
            ) {
                errorValidacion('Categoría inválida.');
            }

            const products = await productModel.getAll({
                categoryId: category === undefined ?
                    undefined : Number(category),
                isActive: true
            });

            return res.json({
                success: true,
                data: { products }
            });

        } catch (err) {
            return manejarError(
                res,
                err,
                'Error al obtener productos'
            );
        }
    },

    // Obtener producto activo por ID.
    async getById(req, res) {
        try {
            const { id } = req.params;

            if (!enteroValido(id)) {
                errorValidacion('ID de producto inválido.');
            }

            const product = await productModel.getById(Number(id));

            if (!product || product.is_active !== true) {
                return res.status(404).json({
                    success: false,
                    message: 'Producto no encontrado'
                });
            }

            return res.json({
                success: true,
                data: { product }
            });

        } catch (err) {
            return manejarError(
                res,
                err,
                'Error al obtener producto'
            );
        }
    },

    // Crear producto.
    async create(req, res) {
        try {
            const datos = validarProducto(req.body, true);

            const product = await productModel.create(datos);

            return res.status(201).json({
                success: true,
                message: 'Producto creado',
                data: { product }
            });

        } catch (err) {
            return manejarError(
                res,
                err,
                'Error al crear producto'
            );
        }
    },

    // Actualizar producto.
    async update(req, res) {
        try {
            const { id } = req.params;

            if (!enteroValido(id)) {
                errorValidacion('ID de producto inválido.');
            }

            const datos = validarProducto(req.body);

            const product = await productModel.update(
                Number(id),
                datos
            );

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Producto no encontrado'
                });
            }

            return res.json({
                success: true,
                message: 'Producto actualizado',
                data: { product }
            });

        } catch (err) {
            return manejarError(
                res,
                err,
                'Error al actualizar producto'
            );
        }
    },

    // Desactivar producto.
    async delete(req, res) {
        try {
            const { id } = req.params;

            if (!enteroValido(id)) {
                errorValidacion('ID de producto inválido.');
            }

            const product = await productModel.delete(Number(id));

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Producto no encontrado o ya desactivado'
                });
            }

            return res.json({
                success: true,
                message: 'Producto desactivado correctamente'
            });

        } catch (err) {
            return manejarError(
                res,
                err,
                'Error al desactivar producto'
            );
        }
    }
};

module.exports = productController;