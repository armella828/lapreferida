const express = require('express');
const fs = require('fs');
const path = require('path');
const { 
  Rol, Usuario, Producto, Pedido, DetallePedido, Venta, sequelize 
} = require('../database');
const { verifyToken, requirePermission } = require('../middleware/auth');

const router = express.Router();
// Directorio de respaldos. Configurable mediante BACKUP_DIR para poder
// apuntar a un storage externo/persistente en el futuro.
// En Render el disco es efímero: los respaldos guardados aquí se pierden
// al reiniciar el servicio. Para conservarlos, usa un bucket (S3, etc.).
const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR || path.join(__dirname, '../backups'));

// Asegurar que el directorio de respaldos existe
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// ── GET /api/backup/list — Listar todos los respaldos locales ────
router.get('/list', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const files = fs.readdirSync(BACKUP_DIR);
    const backups = files
      .filter(f => f.endsWith('.json'))
      .map(filename => {
        const filePath = path.join(BACKUP_DIR, filename);
        const stats = fs.statSync(filePath);
        return {
          filename,
          sizeBytes: stats.size,
          sizeFormatted: (stats.size / 1024).toFixed(2) + ' KB',
          fecha: stats.mtime
        };
      })
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    return res.json({ success: true, backups });
  } catch (err) {
    console.error('Error al listar respaldos:', err);
    return res.status(500).json({ success: false, message: 'Error interno al listar respaldos.' });
  }
});

// ── POST /api/backup/create — Generar un nuevo archivo de respaldo ──
router.post('/create', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const data = await exportarDatosFull();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `la_preferida_backup_${timestamp}.json`;
    const filePath = path.join(BACKUP_DIR, filename);

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');

    return res.status(201).json({
      success: true,
      message: '¡Respaldo de base de datos generado exitosamente!',
      filename,
      sizeBytes: fs.statSync(filePath).size,
      data
    });
  } catch (err) {
    console.error('Error al crear respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al generar el respaldo.' });
  }
});

// ── GET /api/backup/download/:filename — Descargar archivo de respaldo ──
router.get('/download/:filename', verifyToken, requirePermission('config.manage'), (req, res) => {
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(BACKUP_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Archivo de respaldo no encontrado.' });
    }

    return res.download(filePath, filename);
  } catch (err) {
    console.error('Error al descargar respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al descargar el archivo.' });
  }
});

// ── POST /api/backup/restore/:filename — Restaurar desde archivo en servidor ──
router.post('/restore/:filename', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(BACKUP_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Archivo de respaldo no encontrado.' });
    }

    const content = fs.readFileSync(filePath, 'utf8');
    const backupData = JSON.parse(content);

    await restaurarDatosFull(backupData);

    // Emitir socket evento
    const io = req.app.get('io');
    if (io) {
      io.emit('productos-cambiados', { fecha: Date.now() });
    }

    return res.json({ success: true, message: '¡Base de datos restaurada exitosamente desde el respaldo!' });
  } catch (err) {
    console.error('Error al restaurar respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al restaurar los datos: ' + err.message });
  }
});

// ── POST /api/backup/restore-upload — Restaurar desde payload JSON subido ──
router.post('/restore-upload', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const backupData = req.body.backupData;
    if (!backupData || !backupData.tablas) {
      return res.status(400).json({ success: false, message: 'Formato de archivo de respaldo inválido.' });
    }

    await restaurarDatosFull(backupData);

    const io = req.app.get('io');
    if (io) {
      io.emit('productos-cambiados', { fecha: Date.now() });
    }

    return res.json({ success: true, message: '¡Base de datos restaurada exitosamente desde el archivo subido!' });
  } catch (err) {
    console.error('Error al restaurar archivo subido:', err);
    return res.status(500).json({ success: false, message: 'Error al restaurar los datos: ' + err.message });
  }
});

// ── DELETE /api/backup/:filename — Eliminar un archivo de respaldo ──
router.delete('/:filename', verifyToken, requirePermission('config.manage'), (req, res) => {
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(BACKUP_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Archivo de respaldo no encontrado.' });
    }

    fs.unlinkSync(filePath);
    return res.json({ success: true, message: 'Respaldo eliminado.' });
  } catch (err) {
    console.error('Error al eliminar respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al eliminar el respaldo.' });
  }
});

// ── Helpers para Exportar y Restaurar ─────────────────────────
async function exportarDatosFull() {
  const roles = await Rol.findAll({ raw: true });
  const usuarios = await Usuario.findAll({ raw: true });
  const productos = await Producto.findAll({ raw: true });
  const pedidos = await Pedido.findAll({ raw: true });
  const detalle_pedidos = await DetallePedido.findAll({ raw: true });
  const ventas = await Venta.findAll({ raw: true });

  return {
    version: '4.0',
    sistema: 'La Preferida',
    fecha_exportacion: new Date().toISOString(),
    tablas: {
      roles,
      usuarios,
      productos,
      pedidos,
      detalle_pedidos,
      ventas
    }
  };
}

async function restaurarDatosFull(backupData) {
  const { tablas } = backupData;
  if (!tablas) throw new Error('El objeto de respaldo no contiene la propiedad tablas.');

  const t = await sequelize.transaction();

  try {
    // Restaurar Productos si existen
    if (tablas.productos && Array.isArray(tablas.productos)) {
      for (const prod of tablas.productos) {
        await Producto.upsert(prod, { transaction: t });
      }
    }

    // Restaurar Roles si existen
    if (tablas.roles && Array.isArray(tablas.roles)) {
      for (const r of tablas.roles) {
        await Rol.upsert(r, { transaction: t });
      }
    }

    // Restaurar Usuarios si existen
    if (tablas.usuarios && Array.isArray(tablas.usuarios)) {
      for (const u of tablas.usuarios) {
        await Usuario.upsert(u, { transaction: t });
      }
    }

    // Restaurar Pedidos si existen
    if (tablas.pedidos && Array.isArray(tablas.pedidos)) {
      for (const p of tablas.pedidos) {
        await Pedido.upsert(p, { transaction: t });
      }
    }

    // Restaurar DetallePedidos si existen
    if (tablas.detalle_pedidos && Array.isArray(tablas.detalle_pedidos)) {
      for (const dp of tablas.detalle_pedidos) {
        await DetallePedido.upsert(dp, { transaction: t });
      }
    }

    // Restaurar Ventas si existen
    if (tablas.ventas && Array.isArray(tablas.ventas)) {
      for (const v of tablas.ventas) {
        await Venta.upsert(v, { transaction: t });
      }
    }

    await t.commit();
  } catch (err) {
    await t.rollback();
    throw err;
  }
}

module.exports = router;
