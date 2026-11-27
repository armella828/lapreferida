const express = require('express');
const bcrypt = require('bcryptjs');
const { Pedido, DetallePedido, Producto, Usuario, Rol, Venta, Descuento, Op, sequelize } = require('../database');
const { verifyToken, requirePermission, ROL_IDS } = require('../middleware/auth');

const router = express.Router();

const PORCENTAJE_DESCUENTO_PRIMERA_COMPRA = 0.10;

// ── Helper: saber si un cliente aún no tiene ninguna compra ─────
async function tieneDescuentoPrimeraCompra(usuarioId) {
  if (!usuarioId) return false;
  const usuario = await Usuario.findByPk(usuarioId, { attributes: ['id', 'email'] });
  if (!usuario || usuario.email === 'mostrador@lapreferida.com') return false;

  const [ventas, pedidos] = await Promise.all([
    Venta.count({ where: { cliente_id: usuarioId } }),
    Pedido.count({ where: { usuario_id: usuarioId, estado: { [Op.notIn]: ['cancelado'] } } })
  ]);
  return ventas === 0 && pedidos === 0;
}

function calcularDescuento(subtotal, aplica) {
  return aplica ? Math.round(subtotal * PORCENTAJE_DESCUENTO_PRIMERA_COMPRA * 100) / 100 : 0;
}

async function prepararCupon(codigo, subtotal, descuentoBase) {
  if (!codigo) return { codigo: null, descuentoCupon: 0, descuento: null };
  const codigoNormalizado = String(codigo).trim().toUpperCase();
  const cupon = await Descuento.findOne({ where: { codigo: codigoNormalizado } });
  if (!cupon || !cupon.activo) {
    throw new Error('El código de descuento no existe o está inactivo.');
  }
  if (Number(cupon.max_usos) > 0 && Number(cupon.usos) >= Number(cupon.max_usos)) {
    throw new Error('El código de descuento ya agotó sus usos.');
  }
  if (cupon.fecha_expiracion && new Date(cupon.fecha_expiracion) < new Date(new Date().toDateString())) {
    throw new Error('El código de descuento está vencido.');
  }
  const base = Math.max(0, subtotal - descuentoBase);
  const descuentoCupon = Math.round(base * Number(cupon.porcentaje) / 100 * 100) / 100;
  return { codigo: codigoNormalizado, descuentoCupon, descuento: cupon };
}

// ── GET /api/pedidos/descuento-primera-compra ───────────────────
router.get('/descuento-primera-compra', verifyToken, requirePermission('orders.mine'), async (req, res) => {
  try {
    const clienteId = req.query.cliente_id ? Number(req.query.cliente_id) : req.user.id;
    if (clienteId !== req.user.id && req.user.rol_id === ROL_IDS.CLIENTE) {
      return res.status(403).json({ success: false, message: 'No tienes permiso para consultar este descuento.' });
    }
    const disponible = await tieneDescuentoPrimeraCompra(clienteId);
    return res.json({ success: true, descuento_disponible: disponible, porcentaje: 10 });
  } catch (err) {
    console.error('Error al consultar descuento:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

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
router.post('/', verifyToken, requirePermission('orders.create'), async (req, res) => {
  try {
    const { items, notas, metodo_pago, tipo_entrega, fecha_entrega, hora_entrega, direccion, codigo_descuento } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'El pedido debe contener al menos un producto.' });
    }

    // Calcular subtotal, descuento y verificar stock
    let subtotal = 0;
    const detalles = [];
    for (const item of items) {
      const producto = await Producto.findByPk(item.producto_id);
      if (!producto || !producto.activo) {
        return res.status(400).json({ success: false, message: `Producto no disponible: ID ${item.producto_id}` });
      }
      if (producto.stock < item.cantidad) {
        return res.status(400).json({ success: false, message: `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}` });
      }
      const subtotalItem = parseFloat(producto.precio) * item.cantidad;
      subtotal += subtotalItem;
      detalles.push({ producto_id: item.producto_id, cantidad: item.cantidad, precio_unitario: parseFloat(producto.precio), subtotal: subtotalItem });
    }

    const descuentoPrimera = calcularDescuento(subtotal, await tieneDescuentoPrimeraCompra(req.user.id));
    let cupon;
    try {
      cupon = await prepararCupon(codigo_descuento, subtotal, descuentoPrimera);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const descuento = Math.round((descuentoPrimera + cupon.descuentoCupon) * 100) / 100;
    const total = Math.round((subtotal - descuento) * 100) / 100;

    // Crear pedido
    const pedido = await Pedido.create({ usuario_id: req.user.id, subtotal, descuento, descuento_cupon: cupon.descuentoCupon, codigo_descuento: cupon.codigo, total, notas: notas || null, estado: 'pendiente', metodo_pago: metodo_pago || 'efectivo', tipo_entrega: tipo_entrega || 'retiro', fecha_entrega: fecha_entrega || null, hora_entrega: hora_entrega || null, direccion: direccion || null });

    // Crear detalles y descontar stock
    for (const detalle of detalles) {
      await DetallePedido.create({ pedido_id: pedido.id, ...detalle });
      await Producto.decrement('stock', { by: detalle.cantidad, where: { id: detalle.producto_id } });
    }
    if (cupon.descuento) {
      await Descuento.increment('usos', { where: { id: cupon.descuento.id } });
    }

    // Cargar pedido completo para emitir
    const pedidoCompleto = await Pedido.findByPk(pedido.id, {
      include: [
        { model: Usuario, as: 'cliente', attributes: ['id', 'nombre', 'apellido', 'email'] },
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'precio', 'imagen'] }] }
      ]
    });

    // Emitir Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('nuevo-pedido', { pedido: pedidoCompleto });
      io.to('empleados').emit('nuevo-pedido', { pedido: pedidoCompleto });
      io.emit('productos-cambiados', { fecha: Date.now() });
      await verificarStock(io);
    }

    return res.status(201).json({ success: true, message: '¡Pedido realizado exitosamente!', pedido: pedidoCompleto });
  } catch (err) {
    console.error('Error al crear pedido:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── Helper: obtener (o crear) el cliente genérico "Público General" ──
async function obtenerClientePublicoGeneral() {
  let publico = await Usuario.findOne({ where: { email: 'mostrador@lapreferida.com' } });
  if (!publico) {
    publico = await Usuario.create({
      nombre: 'Público',
      apellido: 'General',
      email: 'mostrador@lapreferida.com',
      contrasena: bcrypt.hashSync('mostrador123', 12),
      telefono: '0000-0000',
      rol_id: 3
    });
  } else if (publico.nombre !== 'Público' || publico.apellido !== 'General') {
    await publico.update({ nombre: 'Público', apellido: 'General' });
  }
  return publico;
}

// ── Helper: registrar la venta de un pedido entregado (reutiliza la lógica de pedidos) ─
async function registrarVentaDePedido(pedido) {
  const ventaExistente = await Venta.findOne({ where: { pedido_id: pedido.id } });
  if (ventaExistente) return ventaExistente;
  const count = await Venta.count();
  const numero_venta = `VEN-${(count + 1).toString().padStart(5, '0')}`;
  return Venta.create({
    numero_venta,
    cliente_id: pedido.usuario_id,
    pedido_id: pedido.id,
    subtotal: pedido.subtotal,
    descuento: pedido.descuento,
    descuento_cupon: pedido.descuento_cupon,
    codigo_descuento: pedido.codigo_descuento,
    total: pedido.total,
    metodo_pago: pedido.metodo_pago,
    estado_pago: 'Completado'
  });
}

// ── POST /api/pedidos/mostrador — venta presencial en tienda (Público General o cliente registrado) ─
router.post('/mostrador', verifyToken, requirePermission('orders.create'), async (req, res) => {
  try {
    const { items, notas, metodo_pago, cliente_id, codigo_descuento } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'La venta debe contener al menos un producto.' });
    }

    // Resolver cliente: registrado (opcional) o "Público General" por defecto
    let clienteId;
    if (cliente_id) {
      const cliente = await Usuario.findByPk(cliente_id);
      if (!cliente || Number(cliente.rol_id) !== ROL_IDS.CLIENTE) {
        return res.status(400).json({ success: false, message: 'El cliente seleccionado no es válido.' });
      }
      clienteId = cliente.id;
    } else {
      const publico = await obtenerClientePublicoGeneral();
      clienteId = publico.id;
    }

    // Calcular subtotal, descuento y verificar stock
    let subtotal = 0;
    const detalles = [];
    for (const item of items) {
      const producto = await Producto.findByPk(item.producto_id);
      if (!producto || !producto.activo) {
        return res.status(400).json({ success: false, message: `Producto no disponible: ID ${item.producto_id}` });
      }
      if (producto.stock < item.cantidad) {
        return res.status(400).json({ success: false, message: `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}` });
      }
      const subtotalItem = parseFloat(producto.precio) * item.cantidad;
      subtotal += subtotalItem;
      detalles.push({ producto_id: item.producto_id, cantidad: item.cantidad, precio_unitario: parseFloat(producto.precio), subtotal: subtotalItem });
    }

    const descuentoPrimera = calcularDescuento(subtotal, await tieneDescuentoPrimeraCompra(clienteId));
    let cupon;
    try {
      cupon = await prepararCupon(codigo_descuento, subtotal, descuentoPrimera);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const descuento = Math.round((descuentoPrimera + cupon.descuentoCupon) * 100) / 100;
    const total = Math.round((subtotal - descuento) * 100) / 100;

    // Cobrar: la venta queda entregada de inmediato (retiro en tienda)
    const pedido = await Pedido.create({
      usuario_id: clienteId,
      subtotal,
      descuento,
      descuento_cupon: cupon.descuentoCupon,
      codigo_descuento: cupon.codigo,
      total,
      notas: notas ? `[VENTA MOSTRADOR] ${notas}` : '[VENTA MOSTRADOR]',
      estado: 'entregado',
      metodo_pago: metodo_pago || 'efectivo',
      tipo_entrega: 'retiro',
      fecha_entrega: null,
      hora_entrega: null,
      direccion: null
    });

    // Descontar stock y registrar detalles
    for (const detalle of detalles) {
      await DetallePedido.create({ pedido_id: pedido.id, ...detalle });
      await Producto.decrement('stock', { by: detalle.cantidad, where: { id: detalle.producto_id } });
    }

    if (cupon.descuento) {
      await Descuento.increment('usos', { where: { id: cupon.descuento.id } });
    }

    // Registrar la venta en el historial del día (misma lógica que marcar como entregado)
    await registrarVentaDePedido(pedido);

    // Cargar pedido completo para emitir
    const pedidoCompleto = await Pedido.findByPk(pedido.id, {
      include: [
        { model: Usuario, as: 'cliente', attributes: ['id', 'nombre', 'apellido', 'email'] },
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'precio', 'imagen'] }] }
      ]
    });

    // Emitir Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('nuevo-pedido', { pedido: pedidoCompleto });
      io.to('empleados').emit('nuevo-pedido', { pedido: pedidoCompleto });
      io.to(`cliente-${clienteId}`).emit('estado-pedido', { pedido_id: pedido.id, estado: 'entregado', mensaje: getMensajeEstado('entregado') });
      io.emit('productos-cambiados', { fecha: Date.now() });
      await verificarStock(io);
    }

    return res.status(201).json({ success: true, message: '¡Venta registrada!', pedido: pedidoCompleto });
  } catch (err) {
    console.error('Error al registrar venta de mostrador:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/pedidos/mis-pedidos — pedidos del cliente ─────────
router.get('/mis-pedidos', verifyToken, requirePermission('orders.mine'), async (req, res) => {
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

// ── GET /api/pedidos/:id — obtener detalle de un pedido por ID ──
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const pedido = await Pedido.findByPk(req.params.id, {
      include: [
        { model: Usuario, as: 'cliente', attributes: ['id', 'nombre', 'apellido', 'email', 'telefono'] },
        { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto', attributes: ['id', 'nombre', 'precio', 'imagen'] }] }
      ]
    });
    if (!pedido) {
      return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });
    }
    // Si el usuario es cliente, solo puede ver su propio pedido
    if (req.user.rol_id === ROL_IDS.CLIENTE && pedido.usuario_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Acceso denegado.' });
    }
    return res.json({ success: true, pedido });
  } catch (err) {
    console.error('Error al obtener detalle del pedido:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/pedidos — listar todos (Admin/Empleado) ──────────
router.get('/', verifyToken, requirePermission('orders.read'), async (req, res) => {
  try {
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

// ── PUT /api/pedidos/:id/estado — cambiar estado (Admin/Empleado) ─
router.put('/:id/estado', verifyToken, requirePermission('orders.update'), async (req, res) => {
  try {
    const { estado } = req.body;
    const estadosValidos = ['pendiente', 'aceptado', 'en_preparacion', 'listo', 'entregado', 'cancelado'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ success: false, message: 'Estado inválido.' });
    }

    const pedido = await Pedido.findByPk(req.params.id);
    if (!pedido) return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });

    await pedido.update({ estado, fecha_actualizacion: new Date() });

    if (estado === 'entregado') {
      await registrarVentaDePedido(pedido);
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

// ── DELETE /api/pedidos/:id — cancelar pedido (Admin/Empleado/Cliente propio) ─
router.delete('/:id', verifyToken, requirePermission('orders.cancel'), async (req, res) => {
  try {
    const { user } = req;
    const pedido = await Pedido.findByPk(req.params.id);
    if (!pedido) return res.status(404).json({ success: false, message: 'Pedido no encontrado.' });

    // Solo admin puede cancelar cualquier pedido, cliente solo los suyos pendientes
    if (user.rol_id === ROL_IDS.CLIENTE) {
      if (pedido.usuario_id !== user.id) return res.status(403).json({ success: false, message: 'Acceso denegado.' });
      if (pedido.estado !== 'pendiente') return res.status(400).json({ success: false, message: 'Solo puedes cancelar pedidos pendientes.' });
    }

    // Restaurar stock de los productos si el pedido aún no estaba cancelado
    if (pedido.estado !== 'cancelado') {
      const detalles = await DetallePedido.findAll({ where: { pedido_id: pedido.id } });
      for (const detalle of detalles) {
        await Producto.increment('stock', { by: detalle.cantidad, where: { id: detalle.producto_id } });
      }
    }

    await pedido.update({ estado: 'cancelado', fecha_actualizacion: new Date() });

    const io = req.app.get('io');
    if (io) {
      io.to(`cliente-${pedido.usuario_id}`).emit('estado-pedido', { pedido_id: pedido.id, estado: 'cancelado', mensaje: 'Tu pedido fue cancelado.' });
      io.to('empleados').emit('pedido-cancelado', { pedido_id: pedido.id });
      io.to('admin').emit('pedido-cancelado', { pedido_id: pedido.id });
      io.emit('productos-cambiados', { fecha: Date.now() });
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
