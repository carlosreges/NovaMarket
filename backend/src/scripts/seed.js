require("dotenv").config();

const bcrypt = require("bcryptjs");
const pool = require("../config/db");

async function seed() {
    let client;

    try {
        if (
            process.env.NODE_ENV !== "development" ||
            process.env.SEED_QA !== "true"
        ) {
            throw new Error("Seed autorizado únicamente para QA.");
        }

        const adminPassword = process.env.QA_ADMIN_PASSWORD;
        const clientePassword = process.env.QA_CLIENT_PASSWORD;

        if (!adminPassword ||
            !clientePassword ||
            adminPassword.length < 12 ||
            clientePassword.length < 12 ||
            adminPassword === clientePassword
        ) {
            throw new Error(
                "Configurá dos contraseñas diferentes de al menos 12 caracteres."
            );
        }

        const { productosDemo } = await
        import (
            "../data/productosDemo.mjs"
        );

        client = await pool.connect();

        await client.query("BEGIN");

        await client.query(
            "SELECT pg_advisory_xact_lock(2602, 1)"
        );

        // Categorías oficiales de NovaMarket.
        const categorias = [
            "Computación",
            "Periféricos",
            "Muebles",
            "Almacenamiento externo",
            "Accesorios",
        ];

        const categoryMap = new Map();

        for (const nombre of categorias) {
            await client.query(
                `INSERT INTO categories (name)
         SELECT $1::varchar
         WHERE NOT EXISTS (
           SELECT 1 FROM categories WHERE name = $1
         )`, [nombre]
            );

            const result = await client.query(
                `SELECT id FROM categories
         WHERE name = $1
         ORDER BY id
         LIMIT 1`, [nombre]
            );

            categoryMap.set(nombre, result.rows[0].id);
        }

        // Usuarios ficticios para pruebas.
        const usuarios = [{
                name: "Administrador QA",
                email: "admin@novamarket.com",
                password: adminPassword,
                role: "admin",
                gender: "Masculino",
                birth_date: "1985-01-15",
                province: "Buenos Aires",
            },
            {
                name: "Cliente QA",
                email: "cliente@novamarket.com",
                password: clientePassword,
                role: "customer",
                gender: "Femenino",
                birth_date: "1990-05-20",
                province: "Córdoba",
            },
        ];

        for (const usuario of usuarios) {
            const passwordHash = await bcrypt.hash(
                usuario.password,
                10
            );

            await client.query(
                `INSERT INTO users (
           name, email, password, role,
           gender, birth_date, province
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO NOTHING`, [
                    usuario.name,
                    usuario.email,
                    passwordHash,
                    usuario.role,
                    usuario.gender,
                    usuario.birth_date,
                    usuario.province,
                ]
            );
        }

        // Catálogo oficial de 20 productos.
        for (const producto of productosDemo) {
            const categoryId = categoryMap.get(
                producto.categoria
            );

            if (!categoryId) {
                throw new Error(
                    `Categoría inválida: ${producto.categoria}`
                );
            }

            await client.query(
                `INSERT INTO products (
           code,
           name,
           description,
           price,
           regular_price,
           stock,
           category_id,
           color,
           brand,
           image_url
         )
         VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, $9, $10
         )
         ON CONFLICT (code) DO NOTHING`, [
                    producto.codigo,
                    producto.nombre,
                    producto.descripcion,
                    producto.precio,
                    producto.precioRegular,
                    producto.stock,
                    categoryId,
                    producto.color,
                    producto.marca,
                    producto.imagen || null,
                ]
            );
        }

        await client.query("COMMIT");

        console.log("Seed completado correctamente.");
        console.log("Categorías procesadas:", categorias.length);
        console.log("Productos procesados:", productosDemo.length);
        console.log("Usuarios QA procesados:", usuarios.length);

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("Error en seed:", error.message);
        process.exitCode = 1;

    } finally {
        if (client) {
            client.release();
        }

        await pool.end();
    }
}

seed();