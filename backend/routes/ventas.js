const express = require('express');
const PDFDocument = require('pdfkit');
const { Venta, Pedido, DetallePedido, Producto, Usuario, Op, sequelize } = require('../database');
const { verifyToken, requirePermission, ROL_IDS } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/ventas/estadisticas — Estadísticas (Admin) ──────────────
router.get('/estadisticas', verifyToken, requirePermission('sales.view'), async (req, res) => {
  try {
    const ventas = await Venta.findAll();
    let total = 0;
    let diario = 0;
    let semanal = 0;
    let mensual = 0;
    
    const now = new Date();
    const hoy = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const inicioSemana = new Date(hoy);
    inicioSemana.setDate(hoy.getDate() - hoy.getDay());
    const inicioMes = new Date(now.getFullYear(), now.getMonth(), 1);

    ventas.forEach(v => {
      const vDate = new Date(v.fecha);
      const monto = parseFloat(v.total);
      total += monto;
      if (vDate >= hoy) diario += monto;
      if (vDate >= inicioSemana) semanal += monto;
      if (vDate >= inicioMes) mensual += monto;
    });

    res.json({ success: true, estadisticas: { total, diario, semanal, mensual } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Error al obtener estadísticas.' });
  }
});

// ── GET /api/ventas/mis-compras — Ventas del cliente ──────────────
router.get('/mis-compras', verifyToken, requirePermission('orders.mine'), async (req, res) => {
  try {
    console.log('--- REQ: /api/ventas/mis-compras, userId:', req.user.id);
    const ventas = await Venta.findAll({
      where: { cliente_id: req.user.id },
      include: [
        { 
          model: Pedido, 
          as: 'pedido',
          include: [
            { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto' }] }
          ]
        }
      ],
      order: [['fecha', 'DESC']]
    });
    console.log('--- REQ: /api/ventas/mis-compras completado, encontradas:', ventas.length);
    res.json({ success: true, ventas });
  } catch (err) {
    console.error('--- ERROR en /api/ventas/mis-compras:', err);
    res.status(500).json({ success: false, message: 'Error al listar mis compras.' });
  }
});

// ── GET /api/ventas — Listar todas (Admin) ──────────────
router.get('/', verifyToken, requirePermission('sales.view'), async (req, res) => {
  try {
    const { cliente, fecha_desde, fecha_hasta, metodo_pago, numero_venta } = req.query;
    const where = {};
    
    if (metodo_pago) where.metodo_pago = metodo_pago;
    if (numero_venta) where.numero_venta = { [Op.iLike]: `%${numero_venta}%` };
    if (fecha_desde && fecha_hasta) {
      where.fecha = { [Op.between]: [new Date(fecha_desde), new Date(fecha_hasta + 'T23:59:59')] };
    }

    const includeClient = { model: Usuario, as: 'cliente', attributes: ['id', 'nombre', 'apellido', 'email'] };
    if (cliente) {
      includeClient.where = {
        [Op.or]: [
          { nombre: { [Op.iLike]: `%${cliente}%` } },
          { apellido: { [Op.iLike]: `%${cliente}%` } }
        ]
      };
    }

    const ventas = await Venta.findAll({
      where,
      include: [
        includeClient,
        { model: Pedido, as: 'pedido' }
      ],
      order: [['fecha', 'DESC']]
    });
    res.json({ success: true, ventas });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Error al listar ventas.' });
  }
});

// ── GET /api/ventas/:id/factura — Generar Factura PDF ──────────────
router.get('/:id/factura', verifyToken, async (req, res) => {
  try {
    const venta = await Venta.findByPk(req.params.id, {
      include: [
        { model: Usuario, as: 'cliente' },
        { 
          model: Pedido, 
          as: 'pedido',
          include: [
            { model: DetallePedido, as: 'detalles', include: [{ model: Producto, as: 'producto' }] }
          ]
        }
      ]
    });

    if (!venta) return res.status(404).json({ success: false, message: 'Venta no encontrada.' });

    // Permisos: Admin o el propio cliente
    if (req.user.rol_id !== ROL_IDS.ADMINISTRADOR && venta.cliente_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'No tienes permiso para ver esta factura.' });
    }

    // Crear PDF
    const doc = new PDFDocument({ margin: 50 });
    let filename = `Factura_${venta.numero_venta}.pdf`;
    res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-type', 'application/pdf');

    doc.pipe(res);

    // Header
    doc.fontSize(20).text('La Preferida', { align: 'center' });
    doc.fontSize(12).text('Panadería y Pastelería Artesanal', { align: 'center' });
    doc.fontSize(9).text('Mercado Central, 2da Planta — Yacuiba, Bolivia', { align: 'center' });
    doc.moveDown();
    
    // Info Venta
    doc.fontSize(12).text(`Número de Venta: ${venta.numero_venta}`);
    doc.text(`Fecha: ${new Date(venta.fecha).toLocaleString()}`);
    doc.text(`Método de Pago: ${venta.metodo_pago}`);
    doc.moveDown();

    // Info Cliente
    doc.text(`Cliente: ${venta.cliente.nombre} ${venta.cliente.apellido}`);
    doc.text(`Email: ${venta.cliente.email}`);
    doc.moveDown();

    // Table Header
    doc.font('Helvetica-Bold');
    doc.text('Producto', 50, doc.y, { continued: true, width: 200 });
    doc.text('Cantidad', 250, doc.y, { continued: true, width: 100 });
    doc.text('P.U (Bs)', 350, doc.y, { continued: true, width: 100 });
    doc.text('Subtotal (Bs)', 450, doc.y);
    doc.font('Helvetica');
    doc.moveDown(0.5);

    // Detalles
    const detalles = venta.pedido.detalles;
    for (const d of detalles) {
      const y = doc.y;
      doc.text(d.producto.nombre, 50, y, { width: 200 });
      doc.text(d.cantidad.toString(), 250, y, { width: 100 });
      doc.text(d.precio_unitario.toString(), 350, y, { width: 100 });
      doc.text(d.subtotal.toString(), 450, y);
    }
    
    doc.moveDown();
    doc.font('Helvetica-Bold');
    const subtotal = parseFloat(venta.subtotal || 0).toFixed(2);
    const descuento = parseFloat(venta.descuento || 0).toFixed(2);
    const descuentoCupon = parseFloat(venta.descuento_cupon || 0).toFixed(2);
    if (parseFloat(descuento) > 0) {
      doc.font('Helvetica').text(`Subtotal: Bs. ${subtotal}`, { align: 'right' });
      const descuentoPrimera = parseFloat(descuento) - parseFloat(descuentoCupon);
      if (descuentoPrimera > 0) {
        doc.fillColor('#1e8449').text(`Descuento primera compra: -Bs. ${descuentoPrimera.toFixed(2)}`, { align: 'right' });
      }
      if (parseFloat(descuentoCupon) > 0) {
        doc.fillColor('#1e8449').text(`Cupón ${venta.codigo_descuento || ''}: -Bs. ${descuentoCupon}`, { align: 'right' });
      }
      doc.fillColor('#000000').font('Helvetica-Bold');
    }
    doc.text(`Total a Pagar: Bs. ${venta.total}`, { align: 'right' });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Error al generar factura.' });
  }
});

module.exports = router;
