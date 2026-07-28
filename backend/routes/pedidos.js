const express = require('express');
const { Pedido, DetallePedido, Producto, Usuario, Rol, Venta, Op, sequelize } = require('../database');
const { verifyToken, requireRole, ROL_IDS } = require('../middleware/auth');

const router = express.Router();

// ── Función para verificar y emitir alertas de stock ──────────
async function verificarStock(io) {
  if (!io) return;
  try {
    const productosStockBajo = await Producto.findAll({
      where: { stock: { [Op.lte]: 5, [Op.gt]: 0 }, activo: true }
    });
    const productosSinStock = await Producto.findAll({
      where: { stock: 0, activo: true }
    });
    productosStockBajo.forEach(p => {
      io.to('admin').emit('stock-bajo', { producto: { id: p.id, nombre: p.nombre, stock: p.stock } });
      io.to('empleados').emit('stock-bajo', { producto: { id: p.id, nombre: p.nombre, stock: p.stock } });
    });
    productosSinStock.forEach(p => {
      io.to('admin').emit('sin-stock', { producto: { id: p.id, nombre: p.nombre } });
      io.to('empleados').emit('sin-stock', { producto: { id: p.id, nombre: p.nombre } });
    });
  } catch (err) {
    console.error('Error verificando stock:', err);
  }
}

// ── POST /api/pedidos — crear pedido (Cliente) ─────────────────
router.post('/', verifyToken, requireRole(ROL_IDS.CLIENTE), async (req, res) => {
  try {
    const { items, notas, metodo_pago } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'El pedido debe contener al menos un producto.' });
    }

    // Calcular total y verificar stock
    let total = 0;
    const detalles = [];
    for (const item of items) {
      const producto = await Producto.findByPk(item.producto_id);
      if (!producto || !producto.activo) {
        return res.status(400).json({ success: false, message: `Producto no disponible: ID ${item.producto_id}` });
      }
      if (producto.stock < item.cantidad) {
        return res.status(400).json({ success: false, message: `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}` });
      }
      const subtotal = parseFloat(producto.precio) * item.cantidad;
      total += subtotal;
      detalles.push({ producto_id: item.producto_id, cantidad: item.cantidad, precio_unitario: parseFloat(producto.precio), subtotal });
    }

    // Crear pedido
    const pedido = await Pedido.create({ usuario_id: req.user.id, total, notas: notas || null, estado: 'pendiente', metodo_pago: metodo_pago || 'efectivo' });

    // Crear detalles y descontar stock
    for (const detalle of detalles) {
      await DetallePedido.create({ pedido_id: pedido.id, ...detalle });
      await Producto.decrement('stock', { by: detalle.cantidad, where: { id: detalle.producto_id } });
    }

    // Cargar pedido completo para emitir
    const pedidoCompleto = await Pedido.findByPk(pedido.id, {
      include: [
        { model: Usuario, as: 'cliente', attributes: ['id', 'nombre', 'apellido', 'email'] },
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'precio'] }] }
      ]
    });

    // Emitir Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('nuevo-pedido', { pedido: pedidoCompleto });
      io.to('empleados').emit('nuevo-pedido', { pedido: pedidoCompleto });
      await verificarStock(io);
    }

    return res.status(201).json({ success: true, message: '¡Pedido realizado exitosamente!', pedido: pedidoCompleto });
  } catch (err) {
    console.error('Error al crear pedido:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/pedidos/mis-pedidos — pedidos del cliente ─────────
router.get('/mis-pedidos', verifyToken, requireRole(ROL_IDS.CLIENTE), async (req, res) => {
  try {
    const pedidos = await Pedido.findAll({
      where: { usuario_id: req.user.id },
      include: [
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'precio', 'imagen'] }] }
      ],
      order: [['fecha_pedido', 'DESC']]
    });
    return res.json({ success: true, pedidos });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/pedidos — listar todos (Admin/Empleado) ──────────
router.get('/', verifyToken, async (req, res) => {
  try {
    const { user } = req;
    if (user.rol_id !== ROL_IDS.ADMINISTRADOR && user.rol_id !== ROL_IDS.EMPLEADO) {
      return res.status(403).json({ success: false, message: 'Acceso denegado.' });
    }

    const where = {};
    if (req.query.estado) where.estado = req.query.estado;
    if (req.query.fecha_desde && req.query.fecha_hasta) {
      where.fecha_pedido = { [Op.between]: [new Date(req.query.fecha_desde), new Date(req.query.fecha_hasta + 'T23:59:59')] };
    }

    const pedidos = await Pedido.findAll({
      where,
      include: [
        { model: Usuario, as: 'cliente', attributes: ['id', 'nombre', 'apellido', 'email', 'telefono'] },
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'precio'] }] }
      ],
      order: [['fecha_pedido', 'DESC']]
    });
    return res.json({ success: true, pedidos });
  } catch (err) {
    console.error('Error al listar pedidos:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── PUT /api/pedidos/:id/estado — cambiar estado ──────────────
router.put('/:id/estado', verifyToken, async (req, res) => {
  try {
    const { user } = req;
    if (user.rol_id !== ROL_IDS.ADMINISTRADOR && user.rol_id !== ROL_IDS.EMPLEADO) {
      return res.status(403).json({ success: false, message: 'Acceso denegado.' });
    }
    const { estado } = req.body;
    const estadosValidos = ['pendiente', 'aceptado', 'en_preparacion', 'listo', 'entregado', 'cancelado'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ success: false, message: 'Estado inválido.' });
    }

    const pedido = await Pedido.findByPk(req.params.id);
    if (!pedido) return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });

    await pedido.update({ estado, fecha_actualizacion: new Date() });

    if (estado === 'entregado') {
      const ventaExistente = await Venta.findOne({ where: { pedido_id: pedido.id } });
      if (!ventaExistente) {
        const count = await Venta.count();
        const numero_venta = `VEN-${(count + 1).toString().padStart(5, '0')}`;
        await Venta.create({
          numero_venta,
          cliente_id: pedido.usuario_id,
          pedido_id: pedido.id,
          total: pedido.total,
          metodo_pago: pedido.metodo_pago,
          estado_pago: 'Completado'
        });
      }
    }

    // Emitir evento al cliente correspondiente
    const io = req.app.get('io');
    if (io) {
      io.to(`cliente-${pedido.usuario_id}`).emit('estado-pedido', {
        pedido_id: pedido.id,
        estado,
        mensaje: getMensajeEstado(estado)
      });
      io.to('admin').emit('pedido-actualizado', { pedido_id: pedido.id, estado });
      io.to('empleados').emit('pedido-actualizado', { pedido_id: pedido.id, estado });
    }

    return res.json({ success: true, message: 'Estado del pedido actualizado.', pedido });
  } catch (err) {
    console.error('Error al cambiar estado:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── DELETE /api/pedidos/:id — cancelar pedido ─────────────────
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { user } = req;
    const pedido = await Pedido.findByPk(req.params.id);
    if (!pedido) return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });

    // Solo admin puede cancelar cualquier pedido, cliente solo los suyos pendientes
    if (user.rol_id === ROL_IDS.CLIENTE) {
      if (pedido.usuario_id !== user.id) return res.status(403).json({ success: false, message: 'Acceso denegado.' });
      if (pedido.estado !== 'pendiente') return res.status(400).json({ success: false, message: 'Solo puedes cancelar pedidos pendientes.' });
    }

    await pedido.update({ estado: 'cancelado', fecha_actualizacion: new Date() });

    const io = req.app.get('io');
    if (io) {
      io.to(`cliente-${pedido.usuario_id}`).emit('estado-pedido', { pedido_id: pedido.id, estado: 'cancelado', mensaje: 'Tu pedido fue cancelado.' });
      io.to('empleados').emit('pedido-cancelado', { pedido_id: pedido.id });
      io.to('admin').emit('pedido-cancelado', { pedido_id: pedido.id });
    }

    return res.json({ success: true, message: 'Pedido cancelado.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

function getMensajeEstado(estado) {
  const mensajes = {
    pendiente: 'Tu pedido está pendiente de confirmación.',
    aceptado: '¡Tu pedido fue aceptado! Comenzaremos pronto.',
    en_preparacion: '🔥 Tu pedido está siendo preparado.',
    listo: '✅ ¡Tu pedido está listo para entregar!',
    entregado: '🎉 ¡Tu pedido fue entregado! Que lo disfrutes.',
    cancelado: 'Tu pedido fue cancelado.',
  };
  return mensajes[estado] || 'Estado actualizado.';
}

module.exports = router;
