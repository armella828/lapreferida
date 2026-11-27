const express = require('express');
const fs = require('fs');
const path = require('path');
const { verifyToken, requirePermission } = require('../middleware/auth');

const router = express.Router();
const resultadosPath = path.join(__dirname, '../../analisis/resultados.json');

router.get('/resumen', verifyToken, requirePermission('reports.view'), (req, res) => {
  try {
    if (!fs.existsSync(resultadosPath)) {
      return res.status(404).json({ success: false, message: 'Aún no hay resultados de análisis disponibles.' });
    }
    const resultados = JSON.parse(fs.readFileSync(resultadosPath, 'utf8'));
    return res.json({ success: true, ...resultados });
  } catch (err) {
    console.error('Error al leer resultados de análisis:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

module.exports = router;
