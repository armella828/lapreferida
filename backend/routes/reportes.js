const express = require('express');
const { Usuario, Producto, Pedido, DetallePedido, Op, sequelize } = require('../database');
const { verifyToken, requirePermission, ROL_IDS } = require('../middleware/auth');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

const router = express.Router();

// ── Helpers de fecha ──────────────────────────────────────────
function parseFiltroFechas(query) {
  const where = {};
  if (query.fecha_desde) {
    where.fecha_pedido = where.fecha_pedido || {};
    where.fecha_pedido[Op.gte] = new Date(query.fecha_desde + 'T00:00:00');
  }
  if (query.fecha_hasta) {
    where.fecha_pedido = where.fecha_pedido || {};
    where.fecha_pedido[Op.lte] = new Date(query.fecha_hasta + 'T23:59:59');
  }
  return where;
}

// ── GET /api/reportes/ventas ── Ventas diarias/semanales/mensuales
router.get('/ventas', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const { tipo = 'diario' } = req.query;
    const whereFecha = parseFiltroFechas(req.query);

    let formato, label;
    if (tipo === 'diario')   { formato = 'YYYY-MM-DD'; label = 'Diario'; }
    else if (tipo === 'semanal') { formato = 'IYYY-IW'; label = 'Semanal'; }
    else { formato = 'YYYY-MM'; label = 'Mensual'; }

    const ventas = await Pedido.findAll({
      attributes: [
        [sequelize.fn('TO_CHAR', sequelize.col('fecha_pedido'), formato), 'periodo'],
        [sequelize.fn('COUNT', sequelize.col('Pedidos.id')), 'total_pedidos'],
        [sequelize.fn('SUM', sequelize.col('total')), 'ingresos'],
      ],
      where: { estado: { [Op.in]: ['entregado'] }, ...whereFecha },
      group: [sequelize.fn('TO_CHAR', sequelize.col('fecha_pedido'), formato)],
      order: [[sequelize.fn('TO_CHAR', sequelize.col('fecha_pedido'), formato), 'ASC']],
      raw: true
    });

    return res.json({ success: true, tipo: label, ventas });
  } catch (err) {
    console.error('Error reporte ventas:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/reportes/productos ── Productos más/menos vendidos + bajo stock
router.get('/productos', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const whereFecha = parseFiltroFechas(req.query);
    const pedidoWhere = { estado: 'entregado', ...whereFecha };

    // Más vendidos
    const masVendidos = await DetallePedido.findAll({
      attributes: [
        'producto_id',
        [sequelize.fn('SUM', sequelize.col('DetallePedidos.cantidad')), 'total_vendido'],
        [sequelize.fn('SUM', sequelize.col('DetallePedidos.subtotal')), 'ingresos'],
      ],
      include: [
        { model: Producto, as: 'producto', attributes: ['nombre', 'precio', 'categoria', 'stock'] },
        { model: Pedido, as: 'pedido', attributes: [], where: pedidoWhere, required: true }
      ],
      group: ['producto_id', 'producto.id', 'producto.nombre', 'producto.precio', 'producto.categoria', 'producto.stock'],
      order: [[sequelize.fn('SUM', sequelize.col('DetallePedidos.cantidad')), 'DESC']],
      limit: 20
    });

    // Bajo stock
    const bajoStock = await Producto.findAll({
      where: { stock: { [Op.lte]: 10 }, activo: true },
      attributes: ['id', 'nombre', 'categoria', 'stock', 'precio'],
      order: [['stock', 'ASC']]
    });

    return res.json({
      success: true,
      masVendidos: masVendidos.map(m => ({
        producto_id: m.producto_id,
        nombre: m.producto?.nombre,
        categoria: m.producto?.categoria,
        precio: m.producto?.precio,
        stock: m.producto?.stock,
        total_vendido: parseInt(m.dataValues.total_vendido) || 0,
        ingresos: parseFloat(m.dataValues.ingresos) || 0
      })),
      menosVendidos: masVendidos.slice(-5).reverse().map(m => ({
        producto_id: m.producto_id,
        nombre: m.producto?.nombre,
        total_vendido: parseInt(m.dataValues.total_vendido) || 0
      })),
      bajoStock
    });
  } catch (err) {
    console.error('Error reporte productos:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/reportes/clientes ── Clientes con más compras ───
router.get('/clientes', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const whereFecha = parseFiltroFechas(req.query);
    const pedidoWhere = { estado: 'entregado', ...whereFecha };

    const clientes = await Usuario.findAll({
      attributes: ['id', 'nombre', 'apellido', 'email', 'telefono',
        [sequelize.fn('COUNT', sequelize.col('pedidos.id')), 'total_pedidos'],
        [sequelize.fn('SUM', sequelize.col('pedidos.total')), 'total_gastado']
      ],
      include: [{
        model: Pedido, as: 'pedidos', attributes: [], where: pedidoWhere, required: false
      }],
      where: { rol_id: ROL_IDS.CLIENTE },
      group: ['Usuarios.id'],
      order: [[sequelize.fn('SUM', sequelize.col('pedidos.total')), 'DESC']],
      raw: true
    });

    return res.json({
      success: true,
      clientes: clientes.map(c => ({
        id: c.id, nombre: c.nombre, apellido: c.apellido,
        email: c.email, telefono: c.telefono,
        total_pedidos: parseInt(c.total_pedidos) || 0,
        total_gastado: parseFloat(c.total_gastado) || 0
      }))
    });
  } catch (err) {
    console.error('Error reporte clientes:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/reportes/pedidos-estado ── Pedidos por estado ───
router.get('/pedidos-estado', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const whereFecha = parseFiltroFechas(req.query);
    const pedidos = await Pedido.findAll({
      attributes: ['estado', [sequelize.fn('COUNT', sequelize.col('Pedidos.id')), 'cantidad']],
      where: whereFecha,
      group: ['estado'],
      raw: true
    });
    return res.json({ success: true, pedidos });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/reportes/exportar/excel?tipo= ── Exportar Excel ─
router.get('/exportar/excel', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const { tipo = 'ventas', fecha_desde, fecha_hasta } = req.query;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'La Preferida';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Reporte');

    // Encabezado institucional
    sheet.mergeCells('A1:F1');
    sheet.getCell('A1').value = '🥖 La Preferida — Panadería & Repostería';
    sheet.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FF7B4F2E' } };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.mergeCells('A2:F2');
    sheet.getCell('A2').value = `Reporte de ${tipo.toUpperCase()} — Generado: ${new Date().toLocaleString('es-ES')}`;
    sheet.getCell('A2').font = { italic: true, size: 10, color: { argb: 'FF888888' } };
    sheet.getCell('A2').alignment = { horizontal: 'center' };

    if (fecha_desde || fecha_hasta) {
      sheet.mergeCells('A3:F3');
      sheet.getCell('A3').value = `Período: ${fecha_desde || 'inicio'} — ${fecha_hasta || 'hoy'}`;
      sheet.getCell('A3').alignment = { horizontal: 'center' };
    }

    sheet.addRow([]);

    const headerStyle = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7B4F2E' } }, alignment: { horizontal: 'center' } };

    const whereFecha = {};
    if (fecha_desde) whereFecha.fecha_pedido = { ...(whereFecha.fecha_pedido || {}), [Op.gte]: new Date(fecha_desde + 'T00:00:00') };
    if (fecha_hasta) whereFecha.fecha_pedido = { ...(whereFecha.fecha_pedido || {}), [Op.lte]: new Date(fecha_hasta + 'T23:59:59') };

    if (tipo === 'ventas') {
      const pedidos = await Pedido.findAll({
        include: [{ model: Usuario, as: 'cliente', attributes: ['nombre', 'apellido', 'email'] }],
        where: { estado: 'entregado', ...whereFecha },
        order: [['fecha_pedido', 'DESC']]
      });
      const headerRow = sheet.addRow(['#', 'Cliente', 'Email', 'Total (Bs)', 'Estado', 'Fecha']);
      headerRow.eachCell(cell => Object.assign(cell, headerStyle));
      pedidos.forEach((p, i) => {
        sheet.addRow([i + 1, `${p.cliente?.nombre} ${p.cliente?.apellido}`, p.cliente?.email, parseFloat(p.total), p.estado, new Date(p.fecha_pedido).toLocaleDateString('es-ES')]);
      });
      sheet.getColumn(4).numFmt = '"Bs. "#,##0.00';

    } else if (tipo === 'productos') {
      const productos = await Producto.findAll({ where: { activo: true }, order: [['nombre', 'ASC']] });
      const headerRow = sheet.addRow(['#', 'Nombre', 'Categoría', 'Precio (Bs)', 'Stock', 'Estado']);
      headerRow.eachCell(cell => Object.assign(cell, headerStyle));
      productos.forEach((p, i) => {
        const estado = p.stock === 0 ? 'Sin stock' : p.stock <= 5 ? 'Bajo stock' : 'Disponible';
        sheet.addRow([i + 1, p.nombre, p.categoria, parseFloat(p.precio), p.stock, estado]);
      });

    } else if (tipo === 'clientes') {
      const clientes = await Usuario.findAll({ where: { rol_id: ROL_IDS.CLIENTE }, attributes: ['id', 'nombre', 'apellido', 'email', 'telefono', 'fecha_creacion'] });
      const headerRow = sheet.addRow(['#', 'Nombre', 'Apellido', 'Email', 'Teléfono', 'Registrado']);
      headerRow.eachCell(cell => Object.assign(cell, headerStyle));
      clientes.forEach((c, i) => {
        sheet.addRow([i + 1, c.nombre, c.apellido, c.email, c.telefono || '—', new Date(c.fecha_creacion).toLocaleDateString('es-ES')]);
      });
    }

    // Ajustar anchos
    sheet.columns.forEach(col => { col.width = 20; });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=reporte_${tipo}_${Date.now()}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Error exportar Excel:', err);
    return res.status(500).json({ success: false, message: 'Error al generar Excel.' });
  }
});

// ── GET /api/reportes/exportar/pdf?tipo= ── Exportar PDF ─────
router.get('/exportar/pdf', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const { tipo = 'ventas', fecha_desde, fecha_hasta } = req.query;

    const whereFecha = {};
    if (fecha_desde) whereFecha.fecha_pedido = { ...(whereFecha.fecha_pedido || {}), [Op.gte]: new Date(fecha_desde + 'T00:00:00') };
    if (fecha_hasta) whereFecha.fecha_pedido = { ...(whereFecha.fecha_pedido || {}), [Op.lte]: new Date(fecha_hasta + 'T23:59:59') };

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reporte_${tipo}_${Date.now()}.pdf`);
    doc.pipe(res);

    // ── Header PDF ──
    doc.rect(0, 0, doc.page.width, 80).fill('#7B4F2E');
    doc.fillColor('white').fontSize(20).font('Helvetica-Bold').text('La Preferida', 40, 20);
    doc.fontSize(10).font('Helvetica').text('Panadería & Repostería', 40, 44);
    const titulo = tipo === 'ventas' ? 'Reporte de Ventas' : tipo === 'productos' ? 'Reporte de Productos' : 'Reporte de Clientes';
    doc.fontSize(12).text(titulo, 300, 28, { align: 'right', width: 250 });
    doc.fontSize(9).text(`Generado: ${new Date().toLocaleString('es-ES')}`, 300, 46, { align: 'right', width: 250 });
    doc.moveDown(3.5);

    if (fecha_desde || fecha_hasta) {
      doc.fillColor('#555').fontSize(9).text(`Período: ${fecha_desde || 'inicio'} — ${fecha_hasta || 'hoy'}`, { align: 'center' });
      doc.moveDown(0.5);
    }

    // ── Contenido por tipo ──
    if (tipo === 'ventas') {
      const pedidos = await Pedido.findAll({
        include: [{ model: Usuario, as: 'cliente', attributes: ['nombre', 'apellido'] }],
        where: { estado: 'entregado', ...whereFecha },
        order: [['fecha_pedido', 'DESC']],
        limit: 100
      });

      const total = pedidos.reduce((s, p) => s + parseFloat(p.total), 0);
      doc.fillColor('#7B4F2E').fontSize(11).font('Helvetica-Bold').text(`Total ingresos: Bs. ${total.toFixed(2)}   |   Pedidos entregados: ${pedidos.length}`, { align: 'center' });
      doc.moveDown();

      // Tabla
      const colX = [40, 140, 300, 390, 490];
      const headers = ['#', 'Cliente', 'Email', 'Total', 'Fecha'];
      doc.fillColor('white').rect(40, doc.y, 520, 20).fill('#7B4F2E');
      const startY = doc.y - 20;
      headers.forEach((h, i) => {
        doc.fillColor('white').fontSize(9).font('Helvetica-Bold').text(h, colX[i], startY + 5, { width: colX[i + 1] ? colX[i + 1] - colX[i] : 80 });
      });
      doc.moveDown(0.3);

      pedidos.slice(0, 50).forEach((p, idx) => {
        if (doc.y > 720) { doc.addPage(); }
        const rowY = doc.y;
        if (idx % 2 === 0) doc.fillColor('#FFF9F5').rect(40, rowY, 520, 18).fill('#FFF9F5');
        const row = [(idx + 1).toString(), `${p.cliente?.nombre} ${p.cliente?.apellido}`, `Bs. ${parseFloat(p.total).toFixed(2)}`, new Date(p.fecha_pedido).toLocaleDateString('es-ES')];
        doc.fillColor('#333').fontSize(8).font('Helvetica')
          .text(row[0], colX[0], rowY + 4, { width: 90 })
          .text(row[1], colX[1], rowY + 4, { width: 155 })
          .text(row[2], colX[3], rowY + 4, { width: 90 })
          .text(row[3], colX[4], rowY + 4, { width: 80 });
        doc.y = rowY + 18;
      });

    } else if (tipo === 'productos') {
      const productos = await Producto.findAll({ where: { activo: true }, order: [['nombre', 'ASC']] });
      doc.fillColor('#333').fontSize(10).font('Helvetica').text(`Total de productos activos: ${productos.length}`, { align: 'center' });
      doc.moveDown();

      const colX = [40, 180, 290, 370, 440, 510];
      const headers = ['#', 'Nombre', 'Categoría', 'Precio', 'Stock', 'Estado'];
      doc.fillColor('white').rect(40, doc.y, 520, 20).fill('#7B4F2E');
      const startY = doc.y - 20;
      headers.forEach((h, i) => doc.fillColor('white').fontSize(9).font('Helvetica-Bold').text(h, colX[i], startY + 5, { width: 100 }));
      doc.moveDown(0.3);

      productos.forEach((p, idx) => {
        if (doc.y > 720) { doc.addPage(); }
        const rowY = doc.y;
        if (idx % 2 === 0) doc.fillColor('#FFF9F5').rect(40, rowY, 520, 18).fill('#FFF9F5');
        const estado = p.stock === 0 ? 'Sin stock' : p.stock <= 5 ? 'Bajo stock' : 'OK';
        const color = p.stock === 0 ? '#CC0000' : p.stock <= 5 ? '#CC7700' : '#007700';
        doc.fillColor('#333').fontSize(8).font('Helvetica')
          .text((idx + 1).toString(), colX[0], rowY + 4, { width: 130 })
          .text(p.nombre, colX[1], rowY + 4, { width: 105 })
          .text(p.categoria || '—', colX[2], rowY + 4, { width: 75 })
          .text(`Bs. ${parseFloat(p.precio).toFixed(2)}`, colX[3], rowY + 4, { width: 65 })
          .text(p.stock.toString(), colX[4], rowY + 4, { width: 65 })
          .fillColor(color).text(estado, colX[5], rowY + 4, { width: 60 });
        doc.y = rowY + 18;
      });

    } else if (tipo === 'clientes') {
      const clientes = await Usuario.findAll({ where: { rol_id: ROL_IDS.CLIENTE }, attributes: ['id', 'nombre', 'apellido', 'email', 'telefono', 'fecha_creacion'] });
      doc.fillColor('#333').fontSize(10).font('Helvetica').text(`Total clientes registrados: ${clientes.length}`, { align: 'center' });
      doc.moveDown();

      const colX = [40, 130, 230, 380, 490];
      const headers = ['#', 'Nombre', 'Email', 'Teléfono', 'Registro'];
      doc.fillColor('white').rect(40, doc.y, 520, 20).fill('#7B4F2E');
      const startY = doc.y - 20;
      headers.forEach((h, i) => doc.fillColor('white').fontSize(9).font('Helvetica-Bold').text(h, colX[i], startY + 5, { width: 100 }));
      doc.moveDown(0.3);

      clientes.forEach((c, idx) => {
        if (doc.y > 720) { doc.addPage(); }
        const rowY = doc.y;
        if (idx % 2 === 0) doc.fillColor('#FFF9F5').rect(40, rowY, 520, 18).fill('#FFF9F5');
        doc.fillColor('#333').fontSize(8).font('Helvetica')
          .text((idx + 1).toString(), colX[0], rowY + 4, { width: 85 })
          .text(`${c.nombre} ${c.apellido}`, colX[1], rowY + 4, { width: 95 })
          .text(c.email, colX[2], rowY + 4, { width: 145 })
          .text(c.telefono || '—', colX[3], rowY + 4, { width: 105 })
          .text(new Date(c.fecha_creacion).toLocaleDateString('es-ES'), colX[4], rowY + 4, { width: 80 });
        doc.y = rowY + 18;
      });
    }

    // Footer
    doc.moveDown(2);
    doc.fontSize(8).fillColor('#AAA').text('© La Preferida — Panadería & Repostería. Documento generado automáticamente.', { align: 'center' });
    doc.end();
  } catch (err) {
    console.error('Error exportar PDF:', err);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Error al generar PDF.' });
    }
  }
});

module.exports = router;
