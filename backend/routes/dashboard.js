const express = require('express');
const { Usuario, Producto, Pedido, DetallePedido, Op, sequelize } = require('../database');
const { verifyToken, requirePermission, ROL_IDS } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/dashboard/stats ── KPIs del admin ────────────────
router.get('/stats', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const ahora = new Date();
    const inicioDia  = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const inicioMes  = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

    // Usuarios
    const totalClientes  = await Usuario.count({ where: { rol_id: ROL_IDS.CLIENTE } });
    const totalEmpleados = await Usuario.count({ where: { rol_id: ROL_IDS.EMPLEADO } });

    // Productos
    const totalProductos   = await Producto.count({ where: { activo: true } });
    const stockBajoCount   = await Producto.count({ where: { stock: { [Op.lte]: 5, [Op.gt]: 0 }, activo: true } });
    const sinStockCount    = await Producto.count({ where: { stock: 0, activo: true } });
    const productosBajoStock = await Producto.findAll({
      where: { stock: { [Op.lte]: 5 }, activo: true },
      attributes: ['id', 'nombre', 'stock', 'categoria'],
      order: [['stock', 'ASC']],
      limit: 10
    });

    // Pedidos
    const totalPedidos      = await Pedido.count();
    const pedidosPendientes = await Pedido.count({ where: { estado: 'pendiente' } });
    const pedidosAceptados  = await Pedido.count({ where: { estado: 'aceptado' } });
    const pedidosPrep       = await Pedido.count({ where: { estado: 'en_preparacion' } });
    const pedidosListos     = await Pedido.count({ where: { estado: 'listo' } });
    const pedidosEntregados = await Pedido.count({ where: { estado: 'entregado' } });
    const pedidosCancelados = await Pedido.count({ where: { estado: 'cancelado' } });

    // Ventas (solo pedidos entregados)
    const ventasHoyRaw = await Pedido.findOne({
      attributes: [[sequelize.fn('SUM', sequelize.col('total')), 'total']],
      where: { estado: 'entregado', fecha_pedido: { [Op.gte]: inicioDia } },
      raw: true
    });
    const ventasMesRaw = await Pedido.findOne({
      attributes: [[sequelize.fn('SUM', sequelize.col('total')), 'total']],
      where: { estado: 'entregado', fecha_pedido: { [Op.gte]: inicioMes } },
      raw: true
    });
    const ventasTotalRaw = await Pedido.findOne({
      attributes: [[sequelize.fn('SUM', sequelize.col('total')), 'total']],
      where: { estado: 'entregado' },
      raw: true
    });

    const ventasHoy  = parseFloat(ventasHoyRaw?.total  || 0).toFixed(2);
    const ventasMes  = parseFloat(ventasMesRaw?.total  || 0).toFixed(2);
    const ventasTotal= parseFloat(ventasTotalRaw?.total|| 0).toFixed(2);

    // Últimos 5 pedidos
    const ultimosPedidos = await Pedido.findAll({
      include: [{ model: Usuario, as: 'cliente', attributes: ['nombre', 'apellido'] }],
      order: [['fecha_pedido', 'DESC']],
      limit: 5
    });

    return res.json({
      success: true,
      stats: {
        totalClientes, totalEmpleados, totalProductos,
        stockBajoCount, sinStockCount,
        totalPedidos, pedidosPendientes, pedidosAceptados,
        pedidosPrep, pedidosListos, pedidosEntregados, pedidosCancelados,
        ventasHoy, ventasMes, ventasTotal
      },
      productosBajoStock,
      ultimosPedidos
    });
  } catch (err) {
    console.error('Error en dashboard stats:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// ── GET /api/dashboard/charts ── datos para gráficos ─────────
router.get('/charts', verifyToken, requirePermission('reports.view'), async (req, res) => {
  try {
    const ahora = new Date();

    // Ventas por día (últimos 7 días)
    const hace7dias = new Date(ahora);
    hace7dias.setDate(ahora.getDate() - 6);
    hace7dias.setHours(0, 0, 0, 0);

    const ventasDiariasRaw = await Pedido.findAll({
      attributes: [
        [sequelize.fn('DATE', sequelize.col('fecha_pedido')), 'fecha'],
        [sequelize.fn('SUM', sequelize.col('total')), 'total'],
        [sequelize.fn('COUNT', sequelize.col('Pedidos.id')), 'cantidad']
      ],
      where: { estado: 'entregado', fecha_pedido: { [Op.gte]: hace7dias } },
      group: [sequelize.fn('DATE', sequelize.col('fecha_pedido'))],
      order: [[sequelize.fn('DATE', sequelize.col('fecha_pedido')), 'ASC']],
      raw: true
    });

    // Generar los últimos 7 días (incluyendo días sin ventas)
    const ventasDiarias = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(ahora);
      d.setDate(ahora.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const found = ventasDiariasRaw.find(v => v.fecha === key);
      ventasDiarias.push({ fecha: key, total: found ? parseFloat(found.total) : 0, cantidad: found ? parseInt(found.cantidad) : 0 });
    }

    // Ventas por mes (últimos 12 meses)
    const hace12meses = new Date(ahora);
    hace12meses.setMonth(ahora.getMonth() - 11);
    hace12meses.setDate(1);
    hace12meses.setHours(0, 0, 0, 0);

    const ventasMensualesRaw = await Pedido.findAll({
      attributes: [
        [sequelize.fn('TO_CHAR', sequelize.col('fecha_pedido'), 'YYYY-MM'), 'mes'],
        [sequelize.fn('SUM', sequelize.col('total')), 'total'],
        [sequelize.fn('COUNT', sequelize.col('Pedidos.id')), 'cantidad']
      ],
      where: { estado: 'entregado', fecha_pedido: { [Op.gte]: hace12meses } },
      group: [sequelize.fn('TO_CHAR', sequelize.col('fecha_pedido'), 'YYYY-MM')],
      order: [[sequelize.fn('TO_CHAR', sequelize.col('fecha_pedido'), 'YYYY-MM'), 'ASC']],
      raw: true
    });

    // Generar 12 meses
    const ventasMensuales = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const found = ventasMensualesRaw.find(v => v.mes === key);
      ventasMensuales.push({ mes: key, total: found ? parseFloat(found.total) : 0, cantidad: found ? parseInt(found.cantidad) : 0 });
    }

    // Productos más vendidos (top 8)
    const productosMasVendidos = await DetallePedido.findAll({
      attributes: [
        'producto_id',
        [sequelize.fn('SUM', sequelize.col('DetallePedidos.cantidad')), 'total_vendido'],
        [sequelize.fn('SUM', sequelize.col('DetallePedidos.subtotal')), 'total_ingresos']
      ],
      include: [{ model: Producto, as: 'producto', attributes: ['nombre', 'categoria'] }],
      group: ['producto_id', 'producto.id', 'producto.nombre', 'producto.categoria'],
      order: [[sequelize.fn('SUM', sequelize.col('DetallePedidos.cantidad')), 'DESC']],
      limit: 8,
      raw: false
    });

    // Pedidos por estado
    const pedidosPorEstado = await Pedido.findAll({
      attributes: ['estado', [sequelize.fn('COUNT', sequelize.col('Pedidos.id')), 'cantidad']],
      group: ['estado'],
      raw: true
    });

    return res.json({
      success: true,
      charts: {
        ventasDiarias,
        ventasMensuales,
        productosMasVendidos: productosMasVendidos.map(p => ({
          nombre: p.producto?.nombre || 'Desconocido',
          categoria: p.producto?.categoria,
          total_vendido: parseInt(p.dataValues.total_vendido) || 0,
          total_ingresos: parseFloat(p.dataValues.total_ingresos) || 0
        })),
        pedidosPorEstado
      }
    });
  } catch (err) {
    console.error('Error en dashboard charts:', err);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

module.exports = router;
