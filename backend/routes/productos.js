const express = require('express');
const multer = require('multer');
const { Producto } = require('../database');
const { verifyToken, requirePermission } = require('../middleware/auth');
const cloudinary = require('../config/cloudinary');

const router = express.Router();

// ── Multer: almacenamiento en memoria (no guardar en disco) ────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB máximo
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Solo se permiten archivos de imagen.'));
    }
    cb(null, true);
  }
});

// ── Helper: notificar cambios de catálogo en tiempo real ───────
function emitProductosCambiados(req) {
  const io = req.app.get('io');
  if (!io) return;
  io.emit('productos-cambiados', { fecha: Date.now() });
}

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

// ── GET /api/productos/all — inventario completo (Admin/Empleado) ─
router.get('/all', verifyToken, requirePermission('inventory.view'), async (req, res) => {
  try {
    const productos = await Producto.findAll({ order: [['id', 'ASC']] });
    return res.json({ success: true, productos });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── POST /api/productos — crear producto (Admin) ───────────────
router.post('/', verifyToken, requirePermission('products.manage'), async (req, res) => {
  try {
    const { nombre, descripcion, precio, stock, categoria, imagen } = req.body;
    if (!nombre || precio === undefined) {
      return res.status(400).json({ success: false, message: 'Nombre y precio son requeridos.' });
    }
    const producto = await Producto.create({ nombre, descripcion, precio, stock: stock || 0, categoria: categoria || 'general', imagen });
    emitProductosCambiados(req);
    return res.status(201).json({ success: true, message: 'Producto creado correctamente.', producto });
  } catch (err) {
    console.error('Error al crear producto:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── PUT /api/productos/:id/stock — actualizar solo stock (Admin/Empleado) ─
router.put('/:id/stock', verifyToken, requirePermission('products.stock.manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { stock } = req.body;

    const nuevoStock = Number(stock);
    if (!Number.isInteger(nuevoStock) || nuevoStock < 0) {
      return res.status(400).json({ success: false, message: 'El stock debe ser un número entero mayor o igual a 0.' });
    }

    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ success: false, message: 'Producto no encontrado.' });

    await producto.update({ stock: nuevoStock });

    emitProductosCambiados(req);

    // Emitir alertas de stock si corresponde
    const io = req.app.get('io');
    if (io) {
      if (nuevoStock <= 5 && nuevoStock > 0) {
        io.to('admin').emit('stock-bajo', { producto: { id: producto.id, nombre: producto.nombre, stock: nuevoStock } });
        io.to('empleados').emit('stock-bajo', { producto: { id: producto.id, nombre: producto.nombre, stock: nuevoStock } });
      }
      if (nuevoStock === 0) {
        io.to('admin').emit('sin-stock', { producto: { id: producto.id, nombre: producto.nombre } });
        io.to('empleados').emit('sin-stock', { producto: { id: producto.id, nombre: producto.nombre } });
      }
    }

    return res.json({ success: true, message: 'Stock actualizado.', producto });
  } catch (err) {
    console.error('Error al actualizar stock:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── PUT /api/productos/:id — actualizar (Admin) ────────────────
router.put('/:id', verifyToken, requirePermission('products.manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, precio, stock, categoria, imagen, activo } = req.body;

    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ success: false, message: 'Producto no encontrado.' });

    await producto.update({ nombre, descripcion, precio, stock, categoria, imagen, activo });

    emitProductosCambiados(req);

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
router.delete('/:id', verifyToken, requirePermission('products.manage'), async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.findByPk(id);
    if (!producto) return res.status(404).json({ success: false, message: 'Producto no encontrado.' });
    await producto.update({ activo: false });
    emitProductosCambiados(req);
    return res.json({ success: true, message: 'Producto desactivado correctamente.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── POST /api/productos/upload-imagen — subir imagen a Cloudinary ─
router.post('/upload-imagen', verifyToken, requirePermission('products.manage'), upload.single('imagen'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No se recibió ningún archivo de imagen.' });
    }

    // Verificar que Cloudinary esté configurado
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return res.status(503).json({
        success: false,
        message: 'Cloudinary no está configurado en el servidor. Configura las variables de entorno.'
      });
    }

    // Subir desde buffer en memoria → Cloudinary (sin tocar el disco)
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'la-preferida/productos',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
          transformation: [{ width: 800, height: 800, crop: 'limit', quality: 'auto' }]
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });

    return res.json({ success: true, url: result.secure_url });
  } catch (err) {
    console.error('Error al subir imagen a Cloudinary:', err);
    return res.status(500).json({ success: false, message: 'Error al subir la imagen.' });
  }
});

// ── Multer error handler ────────────────────────────────────────
router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'El archivo supera el tamaño máximo de 5 MB.' });
    }
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err && err.message) {
    return res.status(400).json({ success: false, message: err.message });
  }
  _next(err);
});

module.exports = router;
