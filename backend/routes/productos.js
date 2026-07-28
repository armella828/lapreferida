const express = require('express');
const { Producto } = require('../database');
const { verifyToken, requireRole, ROL_IDS } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/productos — listar todos ──────────────────────────
router.get('/', async (req, res) => {
  try {
    const where = { activo: true };
    if (req.query.categoria) where.categoria = req.query.categoria;

    const productos = await Producto.findAll({
      where,
      order: [['nombre', 'ASC']],
    });
    return res.json({ success: true, productos });
  } catch (err) {
    console.error('Error al listar productos:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/productos/all — todos incluidos inactivos (Admin) ─
router.get('/all', verifyToken, requireRole(ROL_IDS.ADMINISTRADOR), async (req, res) => {
  try {
    const productos = await Producto.findAll({ order: [['id', 'ASC']] });
    return res.json({ success: true, productos });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── POST /api/productos — crear producto (Admin) ───────────────
router.post('/', verifyToken, requireRole(ROL_IDS.ADMINISTRADOR), async (req, res) => {
  try {
    const { nombre, descripcion, precio, stock, categoria, imagen } = req.body;
    if (!nombre || precio === undefined) {
      return res.status(400).json({ success: false, message: 'Nombre y precio son requeridos.' });
    }
    const producto = await Producto.create({ nombre, descripcion, precio, stock: stock || 0, categoria: categoria || 'general', imagen });
    return res.status(201).json({ success: true, message: 'Producto creado correctamente.', producto });
  } catch (err) {
    console.error('Error al crear producto:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── PUT /api/productos/:id — actualizar (Admin) ────────────────
router.put('/:id', verifyToken, requireRole(ROL_IDS.ADMINISTRADOR), async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, precio, stock, categoria, imagen, activo } = req.body;

    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ success: false, message: 'Producto no encontrado.' });

    await producto.update({ nombre, descripcion, precio, stock, categoria, imagen, activo });

    // Emitir evento de stock bajo si corresponde
    const io = req.app.get('io');
    if (io && producto.stock <= 5 && producto.stock > 0) {
      io.to('admin').emit('stock-bajo', { producto: { id: producto.id, nombre: producto.nombre, stock: producto.stock } });
      io.to('empleados').emit('stock-bajo', { producto: { id: producto.id, nombre: producto.nombre, stock: producto.stock } });
    }
    if (io && producto.stock === 0) {
      io.to('admin').emit('sin-stock', { producto: { id: producto.id, nombre: producto.nombre } });
      io.to('empleados').emit('sin-stock', { producto: { id: producto.id, nombre: producto.nombre } });
    }

    return res.json({ success: true, message: 'Producto actualizado.', producto });
  } catch (err) {
    console.error('Error al actualizar producto:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── DELETE /api/productos/:id — eliminar (Admin) ───────────────
router.delete('/:id', verifyToken, requireRole(ROL_IDS.ADMINISTRADOR), async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
    await producto.update({ activo: false });
    return res.json({ success: true, message: 'Producto desactivado correctamente.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

module.exports = router;
