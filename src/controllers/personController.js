// src/controllers/personController.js
const pool = require('../db/db');
const pdfGenerator = require('../utils/pdfGenerator'); // Importar el generador de PDF
const path = require('path');
const fs = require('fs');

const addPerson = async (req, res) => {
    const { nombre, dui, nit, pasaporte, comentario_oficialia, link_referencia } = req.body;

    if (!nombre || !comentario_oficialia) { // Nombre y comentario son obligatorios
        return res.status(400).json({ message: 'Nombre y comentario de oficialía son obligatorios.' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO personas (nombre, dui, nit, pasaporte, comentario_oficialia, link_referencia) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [nombre, dui, nit, pasaporte, comentario_oficialia, link_referencia]
        );
        res.status(201).json({ message: 'Persona agregada exitosamente', person: result.rows[0] });
    } catch (err) {
        console.error('Error al agregar persona:', err.message);
        res.status(500).json({ message: 'Error interno del servidor al agregar persona.' });
    }
};

const searchPersons = async (req, res) => {
    const { query } = req.query;

    if (!query || query.length < 3) {
        return res.status(400).json({ message: 'El término de búsqueda debe tener al menos 3 caracteres.' });
    }

    try {
        const searchTerm = `%${query.toLowerCase()}%`;
        const result = await pool.query(
            `SELECT id, nombre, dui, nit, pasaporte, comentario_oficialia, link_referencia
             FROM personas
             WHERE LOWER(nombre) LIKE $1
                OR (dui IS NOT NULL AND dui LIKE $1)
                OR (nit IS NOT NULL AND nit LIKE $1)
                OR (pasaporte IS NOT NULL AND pasaporte LIKE $1)`,
            [searchTerm]
        );
        res.status(200).json(result.rows);
    } catch (err) {
        console.error('Error al buscar personas:', err.message);
        res.status(500).json({ message: 'Error interno del servidor al buscar personas.' });
    }
};

const getPersonById = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(
            `SELECT id, nombre, dui, nit, pasaporte, comentario_oficialia, link_referencia
             FROM personas
             WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Persona no encontrada.' });
        }
        res.status(200).json(result.rows[0]);
    } catch (err) {
        console.error('Error al obtener persona por ID:', err.message);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
};

const generateSearchPdf = async (req, res) => {
    const { searchTerm, outcome, personId, validationStatus } = req.body;
    // req.user viene del middleware verifyToken que adjunta el usuario decodificado
    // Asegúrate de que el middleware esté adjuntando `req.user`
   const currentUser = req.user ? req.user.username : 'Desconocido'; // Nombre del usuario del token
    const currentUserRole = req.user ? req.user.role : 'Desconocido'; // Rol del usuario del token
    const currentDate = new Date();

    let personData = null;
    if (personId) {
        try {
            const result = await pool.query(
                `SELECT nombre, dui, nit, pasaporte, comentario_oficialia, link_referencia
                 FROM personas
                 WHERE id = $1`,
                [personId]
            );
            personData = result.rows[0];
        } catch (err) {
            console.error('Error al obtener datos de persona para PDF:', err.message);
            // Si hay un error al obtener la persona, personData seguirá siendo null
            // y el PDF se generará sin los detalles de la persona.
        }
    }

    try {
        const pdfBuffer = await pdfGenerator.buildPdf(
            currentUser,
            currentDate,
            searchTerm,
            outcome,          // <-- Pasar el resultado de la búsqueda (Positivo/Negativo/Error)
            personData,
            validationStatus  // <-- Esto parece redundante con 'outcome', podríamos consolidarlo
                              // Si 'outcome' es 'Positivo', entonces 'validationStatus' sería 'Validado'
                              // Si 'outcome' es 'Negativo', 'validationStatus' sería 'No Validado'
                              // Por ahora, lo mantenemos como está si ya lo usas.
        );

        const pdfFileName = `reporte_busqueda_${currentUser.replace(/\s/g, '_')}_${Date.now()}.pdf`;
        const pdfFilePath = path.join(__dirname, '../../temp_pdfs', pdfFileName);

        if (!fs.existsSync(path.join(__dirname, '../../temp_pdfs'))) {
            fs.mkdirSync(path.join(__dirname, '../../temp_pdfs'));
        }

        fs.writeFileSync(pdfFilePath, pdfBuffer);

        res.download(pdfFilePath, pdfFileName, (err) => {
            if (err) {
                console.error('Error al enviar el PDF:', err);
                res.status(500).json({ message: 'Error al descargar el PDF.' });
            }
            fs.unlink(pdfFilePath, (unlinkErr) => {
                if (unlinkErr) console.error('Error al eliminar archivo PDF temporal:', unlinkErr);
            });
        });

    } catch (error) {
        console.error('Error en la generación o envío del PDF:', error);
        res.status(500).json({ message: 'Error al generar el reporte PDF.' });
    }
};

module.exports = {
    addPerson,
    searchPersons,
    getPersonById,
    generateSearchPdf
};