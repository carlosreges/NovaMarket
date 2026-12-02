const { Pool } = require('pg');
require('dotenv').config();

// Determinar si se utiliza una base de datos en la nube.
const usaNube = Boolean(process.env.DATABASE_URL);

let configuracion;

if (usaNube) {
    const databaseUrl = new URL(process.env.DATABASE_URL);

    // Exigir cifrado y verificacion del servidor.
    databaseUrl.searchParams.set('sslmode', 'verify-full');

    configuracion = {
        connectionString: databaseUrl.toString()
    };

} else {
    // Conservar la conexion local de Docker.
    configuracion = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'novamarket'
    };
}

const pool = new Pool(configuracion);

// Verificar conexion al iniciar.
pool.connect((err, client, release) => {
    if (err) {
        console.error(
            'Error conectando a PostgreSQL:',
            err.message
        );
        return;
    }

    console.log(
        '✅ Conectado a PostgreSQL',
        usaNube ?
        '(Neon, nube - SSL seguro)' :
        `(local, base: ${process.env.DB_NAME || 'novamarket'})`
    );

    release();
});

module.exports = pool;