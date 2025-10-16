// server.js
require('dotenv').config(); // Cargar variables de entorno al inicio
const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();
const apiRoutes = require('./src/routes'); // Importar las rutas de la API
const pool = require('./src/db/db'); // Para asegurarnos de que la conexión se inicie

const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors()); // Habilitar CORS para permitir solicitudes desde el frontend
app.use(express.json()); // Habilitar el parsing de JSON en el cuerpo de las solicitudes

// Servir archivos estáticos del frontend (tu carpeta public)
app.use(express.static(path.join(__dirname, 'public')));

// Redirigir la raíz a index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Rutas de la API
app.use('/api', apiRoutes); // Prefijo '/api' para todas tus rutas de API

// Manejo de rutas no encontradas
app.use((req, res, next) => {
    res.status(404).sendFile(path.join(__dirname, 'public', '404.html')); // O enviar un JSON de error
});

// Manejador de errores global
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('¡Algo salió mal en el servidor!');
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
    console.log(`Acceso al frontend en http://localhost:${PORT}`);
});