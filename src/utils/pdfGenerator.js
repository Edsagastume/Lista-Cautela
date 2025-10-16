// src/utils/pdfGenerator.js
const PDFDocument = require('pdfkit');
const path = require('path'); // <-- AGREGAR ESTA LÍNEA

async function buildPdf(
    userName,
    date,
    searchTerm,
    searchOutcome,
    personData,
    validationStatus
) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        let buffers = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
            let pdfBuffer = Buffer.concat(buffers);
            resolve(pdfBuffer);
        });
        doc.on('error', reject);

        // --- AGREGAR EL LOGO AQUÍ ---
        const logoPath = path.join(__dirname, '../assets/logo.png'); // Ruta a tu logo
        try {
            // Posicionar y escalar el logo
            // doc.image(ruta, x, y, {opciones})
            doc.image(logoPath, 50, 40, { width: 50 }); // Ajusta 50 (x), 40 (y), y 100 (width) según necesites
        } catch (error) {
            console.error("Error al cargar la imagen en el PDF:", error.message);
            // Puedes optar por no agregar la imagen si hay un error para que el PDF se siga generando
        }
        // ---------------------------

        // Header (ajusta la posición del texto para que no se superponga con el logo)
        doc.fontSize(20).text('Reporte de Búsqueda de Personas', { align: 'center', y: 70 }); // Ajusta 'y' si el logo ocupa mucho espacio
        doc.moveDown(); // Esto moverá la posición de texto hacia abajo para el siguiente contenido

        // Información del Reporte
        doc.fontSize(12); // Restaura tamaño de fuente si es necesario
        doc.text(`Fecha del Reporte: ${date.toLocaleString()}`, { align: 'left', y: doc.y + 10 }); // Ajusta Y para que no se pegue al título
        doc.text(`Usuario que realizó la búsqueda: ${userName}`);
        doc.text(`Término de Búsqueda: "${searchTerm}"`);
        doc.text(`Resultado de la Búsqueda: ${searchOutcome}`);
        doc.moveDown();

        // Detalles de la Persona (si aplica)
        if (personData && searchOutcome === 'Positivo') {
            doc.fontSize(16).text('Detalles de la Persona Encontrada', { underline: true });
            doc.moveDown();
            doc.fontSize(12).text(`Nombre: ${personData.nombre || 'N/A'}`);
            doc.text(`DUI: ${personData.dui || 'N/A'}`);
            doc.text(`NIT: ${personData.nit || 'N/A'}`);
            doc.text(`Pasaporte: ${personData.pasaporte || 'N/A'}`);
            doc.text(`Comentario de Oficialía: ${personData.comentario_oficialia || 'Sin comentario'}`);
            doc.text(`Link de Referencia: ${personData.link_referencia || 'N/A'}`);
            doc.moveDown(2);
            doc.fontSize(14).text(`Estado de la Coincidencia: ${validationStatus || 'Validado'}`, { align: 'center', bold: true });
        } else if (searchOutcome === 'Negativo') {
            doc.fontSize(14).text('No se encontraron coincidencias para el término de búsqueda.', { align: 'center', bold: true });
        } else if (searchOutcome === 'Error') {
            doc.fontSize(14).text('Error durante la búsqueda de datos.', { align: 'center', bold: true, fill: 'red' });
        }

        doc.moveDown(5);

        // Sección de Firma
        doc.fontSize(12).text('____________________________________', { align: 'center' });
        doc.text(`Firma del Usuario: ${userName}`, { align: 'center' });
      


        doc.end();
    });
}

module.exports = {
    buildPdf
};