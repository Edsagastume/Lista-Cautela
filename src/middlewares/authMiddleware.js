// src/middlewares/authMiddleware.js
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Middleware para verificar el token JWT
const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
        return res.status(403).json({ message: 'Se requiere un token para la autenticación.' });
    }

    const token = authHeader.split(' ')[1]; // Espera "Bearer TOKEN"
    if (!token) {
        return res.status(403).json({ message: 'Formato de token inválido.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(401).json({ message: 'Token no válido o expirado.' });
        }
        req.userId = decoded.id;
        req.userRole = decoded.role;
        req.user = decoded; // Adjuntar el objeto decodificado completo al request
        next();
    });
};

// Middleware para verificar si el usuario es administrador
const authorizeAdmin = (req, res, next) => {
    if (req.userRole !== 'administrador') {
        return res.status(403).json({ message: 'Acceso denegado: Se requieren privilegios de administrador.' });
    }
    next();
};

module.exports = {
    verifyToken,
    authorizeAdmin
};