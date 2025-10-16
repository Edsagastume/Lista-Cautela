// src/routes/index.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const personController = require('../controllers/personController');
const { verifyToken, authorizeAdmin } = require('../middlewares/authMiddleware');

console.log('--- Debugging Routes Import ---');
console.log('typeof personController:', typeof personController);
console.log('personController:', personController); // Esto te mostrará el objeto exportado
console.log('typeof personController.searchPersons:', typeof personController.searchPersons);
console.log('-----------------------------');

// Rutas de Autenticación
router.post('/register', authController.registerUser);
router.post('/login', authController.loginUser);

// Rutas de Personas (protegidas por token JWT)



router.get('/persons/search', verifyToken, personController.searchPersons); 
router.get('/persons/:id', verifyToken, personController.getPersonById);
router.post('/persons', verifyToken, authorizeAdmin, personController.addPerson);
router.post('/generate-pdf', verifyToken, personController.generateSearchPdf);

module.exports = router;