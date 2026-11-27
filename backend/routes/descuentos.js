const express = require('express');
const { Descuento } = require('../database');
const { verifyToken, requirePermission } = require('../middleware/auth');

const router = express.Router();

function normalizar(codigo) {
  return String(codigo || '').trim().toUpperCase();
}

function estaVigente(descuento) {
  if (!descuento || !descuento.activo) return false;
  if (Number(descuento.max_usos) > 0 && Number(descuento.usos) >= Number(descuento.max_usos)) return false;
  if (descuento.fecha_expiracion && new Date(descuento.fecha_expiracion) < new Date(new Date().toDateString())) return false;
  return true;
}

router.get('/validar', verifyToken, async (req, res) => {
  try {
    const codigo = normalizar(req.query.codigo);
    if (!codigo) {
      return res.status(400).json({ success: false, message: 'Ingresa un código de descuento.' });
    }
    const descuento = await Descuento.findOne({ where: { codigo } });
    if (!estaVigente(descuento)) {
      return res.status(404).json({ success: false, message: 'El código no existe, está inactivo, venció o agotó sus usos.' });
    }
    return res.json({
      success: true,
      valido: true,
      descuento: {
        id: descuento.id,
        codigo: descuento.codigo,
        porcentaje: Number(descuento.porcentaje)
      }
    });
  } catch (err) {
    console.error('Error al validar descuento:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

router.get('/', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const descuentos = await Descuento.findAll({ order: [['fecha_creacion', 'DESC'], ['id', 'DESC']] });
    return res.json({ success: true, descuentos });
  } catch (err) {
    console.error('Error al listar descuentos:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

router.post('/', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const { codigo, porcentaje, max_usos, fecha_expiracion } = req.body;
    const codigoNormalizado = normalizar(codigo);
    const valorPorcentaje = Number(porcentaje);
    const usosMaximos = max_usos === undefined || max_usos === '' ? 0 : Number(max_usos);

    if (!codigoNormalizado) {
      return res.status(400).json({ success: false, message: 'El código es obligatorio.' });
    }
    if (!Number.isFinite(valorPorcentaje) || valorPorcentaje <= 0 || valorPorcentaje > 100) {
      return res.status(400).json({ success: false, message: 'El porcentaje debe estar entre 1 y 100.' });
    }
    if (!Number.isInteger(usosMaximos) || usosMaximos < 0) {
      return res.status(400).json({ success: false, message: 'El máximo de usos debe ser 0 o un número entero positivo.' });
    }

    const existente = await Descuento.findOne({ where: { codigo: codigoNormalizado } });
    if (existente) {
      return res.status(409).json({ success: false, message: 'Ya existe un descuento con ese código.' });
    }

    const descuento = await Descuento.create({
      codigo: codigoNormalizado,
      porcentaje: valorPorcentaje,
      activo: true,
      max_usos: usosMaximos,
      usos: 0,
      fecha_expiracion: fecha_expiracion || null
    });

    return res.status(201).json({ success: true, message: 'Descuento creado correctamente.', descuento });
  } catch (err) {
    console.error('Error al crear descuento:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

router.put('/:id', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const descuento = await Descuento.findByPk(req.params.id);
    if (!descuento) {
      return res.status(404).json({ success: false, message: 'Descuento no encontrado.' });
    }

    const cambios = {};
    if (req.body.porcentaje !== undefined) {
      const valor = Number(req.body.porcentaje);
      if (!Number.isFinite(valor) || valor <= 0 || valor > 100) {
        return res.status(400).json({ success: false, message: 'El porcentaje debe estar entre 1 y 100.' });
      }
      cambios.porcentaje = valor;
    }
    if (req.body.activo !== undefined) cambios.activo = !!req.body.activo;
    if (req.body.max_usos !== undefined) {
      const usos = Number(req.body.max_usos);
      if (!Number.isInteger(usos) || usos < 0) {
        return res.status(400).json({ success: false, message: 'El máximo de usos no es válido.' });
      }
      cambios.max_usos = usos;
    }
    if (req.body.fecha_expiracion !== undefined) cambios.fecha_expiracion = req.body.fecha_expiracion || null;

    await descuento.update(cambios);
    return res.json({ success: true, message: 'Descuento actualizado.', descuento });
  } catch (err) {
    console.error('Error al actualizar descuento:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

router.delete('/:id', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const descuento = await Descuento.findByPk(req.params.id);
    if (!descuento) {
      return res.status(404).json({ success: false, message: 'Descuento no encontrado.' });
    }
    await descuento.destroy();
    return res.json({ success: true, message: 'Descuento eliminado.' });
  } catch (err) {
    console.error('Error al eliminar descuento:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

module.exports = router;
