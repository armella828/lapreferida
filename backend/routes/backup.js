const express = require('express');
const fs = require('fs');
const path = require('path');
const { 
  Rol, Usuario, Producto, Pedido, DetallePedido, Venta, Descuento, sequelize 
} = require('../database');
const { verifyToken, requirePermission } = require('../middleware/auth');

const router = express.Router();

// Directorio de respaldos
const BACKUP_DIR = path.resolve(process.env.BACKUP_DIR || path.join(__dirname, '../backups'));

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// ── GET /api/backup/list — Listar todos los respaldos locales ────
router.get('/list', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const files = await fs.promises.readdir(BACKUP_DIR);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const backups = await Promise.all(
      jsonFiles.map(async (filename) => {
        const filePath = path.join(BACKUP_DIR, filename);
        const stats = await fs.promises.stat(filePath);
        return {
          filename,
          isEmergency: filename.startsWith('EMERGENCIA_'),
          sizeBytes: stats.size,
          sizeFormatted: (stats.size / 1024).toFixed(2) + ' KB',
          fecha: stats.mtime
        };
      })
    );

    backups.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    return res.json({ success: true, backups });
  } catch (err) {
    console.error('Error al listar respaldos:', err);
    return res.status(500).json({ success: false, message: 'Error interno al listar respaldos.' });
  }
});

// ── POST /api/backup/create — Generar respaldo ultrarrápido ────
router.post('/create', verifyToken, requirePermission('config.manage'), async (req, res) => {
  const start = Date.now();
  try {
    const data = await exportarDatosFull();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `la_preferida_backup_${timestamp}.json`;
    const filePath = path.join(BACKUP_DIR, filename);

    const jsonString = JSON.stringify(data);
    await fs.promises.writeFile(filePath, jsonString, 'utf8');

    const durationMs = Date.now() - start;

    return res.status(201).json({
      success: true,
      message: `¡Respaldo generado en ${(durationMs / 1000).toFixed(2)}s exitosamente!`,
      filename,
      sizeBytes: Buffer.byteLength(jsonString),
      durationMs,
      data
    });
  } catch (err) {
    console.error('Error al crear respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al generar el respaldo: ' + err.message });
  }
});

// ── GET /api/backup/download/:filename — Descargar archivo de respaldo JSON ────
router.get('/download/:filename', verifyToken, requirePermission('config.manage'), async (req, res) => {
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

// ── GET /api/backup/download-sql — Generar volcado SQL Seguro ────
router.get('/download-sql', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const data = await exportarDatosFull();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `la_preferida_dump_seguro_${timestamp}.sql`;

    const sqlContent = generarDumpSQLSeguro(data);

    res.setHeader('Content-Type', 'application/sql');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(sqlContent);
  } catch (err) {
    console.error('Error al generar dump SQL seguro:', err);
    return res.status(500).json({ success: false, message: 'Error al generar archivo SQL.' });
  }
});

// ── POST /api/backup/restore/:filename — Restauración por lotes de alta velocidad ────
router.post('/restore/:filename', verifyToken, requirePermission('config.manage'), async (req, res) => {
  const start = Date.now();
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(BACKUP_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Archivo de respaldo no encontrado.' });
    }

    const content = await fs.promises.readFile(filePath, 'utf8');
    const backupData = JSON.parse(content);

    const preservarCompras = req.body.preservarCompras !== false;

    const resultado = await restaurarDatosFull(backupData, { preservarCompras });

    const io = req.app.get('io');
    if (io) {
      io.emit('productos-cambiados', { fecha: Date.now() });
    }

    const durationMs = Date.now() - start;
    let detalleMsg = `¡Base de datos restaurada en ${(durationMs / 1000).toFixed(2)}s exitosamente!`;
    if (resultado.preservarCompras) {
      detalleMsg += ' Modo Seguro: Compras, pedidos y ventas protegidos intactos.';
    }

    return res.json({ 
      success: true, 
      message: detalleMsg,
      emergencyBackup: resultado.emergencyBackup,
      preservarCompras: resultado.preservarCompras,
      durationMs
    });
  } catch (err) {
    console.error('Error al restaurar respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al restaurar los datos: ' + err.message });
  }
});

// ── POST /api/backup/restore-upload — Restaurar desde JSON subido ────
router.post('/restore-upload', verifyToken, requirePermission('config.manage'), async (req, res) => {
  const start = Date.now();
  try {
    const backupData = req.body.backupData;
    if (!backupData || !backupData.tablas) {
      return res.status(400).json({ success: false, message: 'Formato de archivo de respaldo inválido.' });
    }

    const preservarCompras = req.body.preservarCompras !== false;

    const resultado = await restaurarDatosFull(backupData, { preservarCompras });

    const io = req.app.get('io');
    if (io) {
      io.emit('productos-cambiados', { fecha: Date.now() });
    }

    const durationMs = Date.now() - start;
    let detalleMsg = `¡Base de datos restaurada en ${(durationMs / 1000).toFixed(2)}s exitosamente desde archivo subido!`;
    if (resultado.preservarCompras) {
      detalleMsg += ' Modo Seguro: Compras, pedidos y ventas protegidos intactos.';
    }

    return res.json({ 
      success: true, 
      message: detalleMsg,
      emergencyBackup: resultado.emergencyBackup,
      preservarCompras: resultado.preservarCompras,
      durationMs
    });
  } catch (err) {
    console.error('Error al restaurar archivo subido:', err);
    return res.status(500).json({ success: false, message: 'Error al restaurar los datos: ' + err.message });
  }
});

// ── DELETE /api/backup/:filename — Eliminar un archivo de respaldo ────
router.delete('/:filename', verifyToken, requirePermission('config.manage'), async (req, res) => {
  try {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(BACKUP_DIR, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Archivo de respaldo no encontrado.' });
    }

    await fs.promises.unlink(filePath);
    return res.json({ success: true, message: 'Respaldo eliminado.' });
  } catch (err) {
    console.error('Error al eliminar respaldo:', err);
    return res.status(500).json({ success: false, message: 'Error al eliminar el respaldo.' });
  }
});

// ── Helpers Optimizados: Exportación Paralela y Restauración Masiva ──────────

// ⚡ 1. Exportación Paralela en una sola ronda de base de datos
async function exportarDatosFull() {
  const [
    roles,
    usuarios,
    productos,
    descuentos,
    pedidos,
    detalle_pedidos,
    ventas
  ] = await Promise.all([
    Rol.findAll({ raw: true, order: [['id', 'ASC']] }),
    Usuario.findAll({ raw: true, order: [['id', 'ASC']] }),
    Producto.findAll({ raw: true, order: [['id', 'ASC']] }),
    Descuento.findAll({ raw: true, order: [['id', 'ASC']] }),
    Pedido.findAll({ raw: true, order: [['id', 'ASC']] }),
    DetallePedido.findAll({ raw: true, order: [['id', 'ASC']] }),
    Venta.findAll({ raw: true, order: [['id', 'ASC']] })
  ]);

  return {
    version: '5.0',
    sistema: 'La Preferida',
    fecha_exportacion: new Date().toISOString(),
    resumen: {
      roles: roles.length,
      usuarios: usuarios.length,
      productos: productos.length,
      descuentos: descuentos.length,
      pedidos: pedidos.length,
      detalle_pedidos: detalle_pedidos.length,
      ventas: ventas.length
    },
    tablas: {
      roles,
      usuarios,
      productos,
      descuentos,
      pedidos,
      detalle_pedidos,
      ventas
    }
  };
}

// 🛡️ Snapshot de emergencia rápido
async function crearBackupEmergencia(motivo = 'pre_restauracion') {
  try {
    const data = await exportarDatosFull();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `EMERGENCIA_${motivo}_${timestamp}.json`;
    const filePath = path.join(BACKUP_DIR, filename);
    await fs.promises.writeFile(filePath, JSON.stringify(data), 'utf8');
    return filename;
  } catch (err) {
    console.error('⚠️ No se pudo crear snapshot de emergencia:', err);
    return null;
  }
}

// ⚡ 2. Inserción masiva por lotes (Bulk Upsert): 1 query por tabla en vez de N queries
async function bulkUpsertTable(Model, items, t) {
  if (!items || !Array.isArray(items) || items.length === 0) return;

  // Filtrar campos a actualizar en conflicto de clave 'id'
  const sample = items[0];
  const updateFields = Object.keys(sample).filter(k => k !== 'id');

  // Procesar en lotes de 200 registros para evitar límites de parámetros SQL
  const CHUNK_SIZE = 200;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    await Model.bulkCreate(chunk, {
      updateOnDuplicate: updateFields.length ? updateFields : undefined,
      transaction: t,
      validate: false // acelera notablemente la importación de respaldos ya validados
    });
  }
}

// ⚡ 3. Sincronización de todas las secuencias en UNA sola consulta SQL
async function sincronizarSecuenciasPostgreSQL(t) {
  try {
    await sequelize.query(`
      DO $$
      DECLARE
        tbl text;
        seq_name text;
        max_id bigint;
      BEGIN
        FOREACH tbl IN ARRAY ARRAY['roles', 'usuarios', 'productos', 'descuentos', 'pedidos', 'detalle_pedidos', 'ventas']
        LOOP
          seq_name := pg_get_serial_sequence('"' || tbl || '"', 'id');
          IF seq_name IS NOT NULL THEN
            EXECUTE 'SELECT COALESCE(MAX(id), 0) FROM "' || tbl || '"' INTO max_id;
            IF max_id > 0 THEN
              PERFORM setval(seq_name, max_id, true);
            ELSE
              PERFORM setval(seq_name, 1, false);
            END IF;
          END IF;
        END LOOP;
      END $$;
    `, { transaction: t });
  } catch (seqErr) {
    console.warn('Aviso al sincronizar secuencias:', seqErr.message);
  }
}

// ⚡ 4. Restauración optimizada
async function restaurarDatosFull(backupData, { preservarCompras = true } = {}) {
  const { tablas } = backupData;
  if (!tablas) throw new Error('El objeto de respaldo no contiene la propiedad tablas.');

  // Snapshot de emergencia previo
  const emergencyBackup = await crearBackupEmergencia('pre_restauracion');

  const t = await sequelize.transaction();

  try {
    // Restaurar tablas maestras por lote
    if (tablas.roles) await bulkUpsertTable(Rol, tablas.roles, t);
    if (tablas.usuarios) await bulkUpsertTable(Usuario, tablas.usuarios, t);
    if (tablas.productos) await bulkUpsertTable(Producto, tablas.productos, t);
    if (tablas.descuentos) await bulkUpsertTable(Descuento, tablas.descuentos, t);

    // Restaurar transaccionales solo si no está activo el modo seguro
    if (!preservarCompras) {
      if (tablas.pedidos) await bulkUpsertTable(Pedido, tablas.pedidos, t);
      if (tablas.detalle_pedidos) await bulkUpsertTable(DetallePedido, tablas.detalle_pedidos, t);
      if (tablas.ventas) await bulkUpsertTable(Venta, tablas.ventas, t);
    }

    // Sincronizar secuencias
    await sincronizarSecuenciasPostgreSQL(t);

    await t.commit();
    return { emergencyBackup, preservarCompras };
  } catch (err) {
    await t.rollback();
    throw err;
  }
}

function generarDumpSQLSeguro(data) {
  let sql = `-- =========================================================\n`;
  sql += `-- BASE DE DATOS: la_preferida\n`;
  sql += `-- SISTEMA: Panadería & Repostería "La Preferida"\n`;
  sql += `-- RESPALDO SQL SEGURO OPTIMIZADO (Sin DROP CASCADE)\n`;
  sql += `-- FECHA: ${data.fecha_exportacion}\n`;
  sql += `-- =========================================================\n\n`;
  sql += `BEGIN;\n\n`;

  const escapeVal = (v) => {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return v;
    if (v instanceof Date) return `'${v.toISOString()}'`;
    return `'${String(v).replace(/'/g, "''")}'`;
  };

  const dumpTable = (tableName, rows) => {
    if (!rows || rows.length === 0) return;
    sql += `-- ── Tabla: ${tableName} (${rows.length} registros) ──\n`;
    for (const row of rows) {
      const cols = Object.keys(row);
      const vals = cols.map(c => escapeVal(row[c]));
      const updateSet = cols
        .filter(c => c !== 'id')
        .map(c => `"${c}" = EXCLUDED."${c}"`)
        .join(', ');

      sql += `INSERT INTO "${tableName}" (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${vals.join(', ')}) ON CONFLICT ("id") DO UPDATE SET ${updateSet};\n`;
    }
    sql += `\n`;
  };

  dumpTable('roles', data.tablas.roles);
  dumpTable('usuarios', data.tablas.usuarios);
  dumpTable('productos', data.tablas.productos);
  dumpTable('descuentos', data.tablas.descuentos);
  dumpTable('pedidos', data.tablas.pedidos);
  dumpTable('detalle_pedidos', data.tablas.detalle_pedidos);
  dumpTable('ventas', data.tablas.ventas);

  sql += `-- ── Sincronización de Secuencias ──\n`;
  sql += `DO $$
DECLARE
  tbl text;
  seq text;
  max_id bigint;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['roles', 'usuarios', 'productos', 'descuentos', 'pedidos', 'detalle_pedidos', 'ventas'] LOOP
    seq := pg_get_serial_sequence('"' || tbl || '"', 'id');
    IF seq IS NOT NULL THEN
      EXECUTE 'SELECT COALESCE(MAX(id), 0) FROM "' || tbl || '"' INTO max_id;
      IF max_id > 0 THEN
        PERFORM setval(seq, max_id, true);
      ELSE
        PERFORM setval(seq, 1, false);
      END IF;
    END IF;
  END LOOP;
END $$;\n\n`;

  sql += `COMMIT;\n`;
  return sql;
}

module.exports = router;
