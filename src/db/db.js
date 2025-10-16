// src/db/db.js
require('dotenv').config(); // Cargar variables de entorno

const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

pool.on('connect', () => {
    console.log('Conectado a la base de datos PostgreSQL.');
});

pool.on('error', (err) => {
    console.error('Error al conectar a la base de datos PostgreSQL:', err.message, err.stack);
    process.exit(1); // Terminar la aplicación si hay un error crítico de DB
});

module.exports = pool;