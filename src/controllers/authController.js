// src/controllers/authController.js
const pool = require('../db/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const registerUser = async (req, res) => {
    const { nombre_usuario, codigo_usuario, password, tipo_usuario } = req.body;

    // Validación básica
    if (!nombre_usuario || !codigo_usuario || !password || !tipo_usuario) {
        return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
    }
    if (!['administrador', 'consulta'].includes(tipo_usuario)) {
        return res.status(400).json({ message: 'Tipo de usuario inválido.' });
    }

    try {
        // Hashear la contraseña
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const result = await pool.query(
            'INSERT INTO usuarios (nombre_usuario, codigo_usuario, password_hash, tipo_usuario) VALUES ($1, $2, $3, $4) RETURNING id, nombre_usuario, tipo_usuario',
            [nombre_usuario, codigo_usuario, passwordHash, tipo_usuario]
        );
        res.status(201).json({ message: 'Usuario registrado exitosamente', user: result.rows[0] });
    } catch (err) {
        if (err.code === '23505') { // Error de duplicado (unique_violation)
            return res.status(409).json({ message: 'El nombre de usuario o código de usuario ya existe.' });
        }
        console.error('Error al registrar usuario:', err.message);
        res.status(500).json({ message: 'Error interno del servidor al registrar usuario.' });
    }
};

const loginUser = async (req, res) => {
    const { nombre_usuario, codigo_usuario } = req.body;

    if (!nombre_usuario || !codigo_usuario) {
        return res.status(400).json({ message: 'Nombre de usuario y código de usuario son obligatorios.' });
    }

    try {
        const result = await pool.query(
            'SELECT id, nombre_usuario, password_hash, tipo_usuario FROM usuarios WHERE nombre_usuario = $1',
            [nombre_usuario]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ message: 'Credenciales inválidas.' });
        }

        // En este caso, el "código_usuario" se usa como contraseña.
        // Aquí comparamos el código de usuario proporcionado con el password_hash almacenado.
        const isMatch = await bcrypt.compare(codigo_usuario, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ message: 'Credenciales inválidas.' });
        }

        // Generar un token JWT
        const token = jwt.sign(
            { id: user.id, role: user.tipo_usuario, username: user.nombre_usuario },
            process.env.JWT_SECRET,
            { expiresIn: '1h' } // Token expira en 1 hora
        );

        res.status(200).json({
            message: 'Inicio de sesión exitoso',
            token,
            user: {
                id: user.id,
                username: user.nombre_usuario,
                role: user.tipo_usuario
            }
        });

    } catch (err) {
        console.error('Error al iniciar sesión:', err.message);
        res.status(500).json({ message: 'Error interno del servidor al iniciar sesión.' });
    }
};

module.exports = {
    registerUser,
    loginUser
};