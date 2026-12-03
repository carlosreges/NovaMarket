require('dotenv').config();
// Validar configuracion antes de iniciar en produccion.
if (process.env.NODE_ENV === 'production') {
    const errores = [];

    if (!process.env.DATABASE_URL) {
        errores.push('DATABASE_URL requerida');
    } else {
        try {
            const url = new URL(process.env.DATABASE_URL);

            if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
                errores.push('DATABASE_URL invalida');
            }
        } catch {
            errores.push('DATABASE_URL invalida');
        }
    }

    if (Buffer.byteLength(process.env.JWT_SECRET || '', 'utf8') < 32) {
        errores.push('JWT_SECRET debe tener al menos 32 bytes');
    }

    try {
        const frontend = new URL(process.env.FRONTEND_URL);

        if (
            frontend.protocol !== 'https:' ||
            frontend.origin !== process.env.FRONTEND_URL
        ) {
            errores.push('FRONTEND_URL debe ser un origen HTTPS');
        }
    } catch {
        errores.push('FRONTEND_URL requerida');
    }

    if (process.env.SEED_QA === 'true') {
        errores.push('SEED_QA debe estar desactivado');
    }

    if (errores.length) {
        console.error(errores.join('\n'));
        process.exit(1);
    }
}

const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor backend NovaMarket corriendo en http://localhost:${PORT}`);
  console.log(`📊 Entorno: ${process.env.NODE_ENV || 'development'}`);
});