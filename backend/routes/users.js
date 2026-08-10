const express = require('express');
const { Usuario, Rol, Op } = require('../database');
const { verifyToken, requirePermission } = require('../middleware/auth');

const router = express.Router();

// GET /api/users — Solo Administrador
router.get('/', verifyToken, requirePermission('users.read'), async (req, res) => {
  try {
    const users = await Usuario.findAll({
      attributes: { exclude: ['contrasena'] },
      include: [{ model: Rol, as: 'rol', attributes: ['nombre_rol'] }],
      order: [['fecha_creacion', 'DESC']]
    });

    const formattedUsers = users.map(u => ({
      id: u.id,
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      telefono: u.telefono,
      rol_id: u.rol_id,
      fecha_creacion: u.fecha_creacion,
      nombre_rol: u.rol.nombre_rol
    }));

    return res.json({ success: true, users: formattedUsers });
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// GET /api/users/clientes — Listar clientes registrados (Admin/Empleado)
router.get('/clientes', verifyToken, requirePermission('orders.read'), async (req, res) => {
  try {
    const clientes = await Usuario.findAll({
      where: { rol_id: 3 },
      attributes: ['id', 'nombre', 'apellido', 'email', 'telefono'],
      order: [['nombre', 'ASC']]
    });
    return res.json({ success: true, clientes });
  } catch (error) {
    console.error('Error al listar clientes:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// GET /api/users/stats — Estadísticas para dashboard admin (solo Admin)
router.get('/stats', verifyToken, requirePermission('users.stats'), async (req, res) => {
  try {
    const totalUsuarios = await Usuario.count();
    const totalAdmins = await Usuario.count({ where: { rol_id: 1 } });
    const totalEmpleados = await Usuario.count({ where: { rol_id: 2 } });
    const totalClientes = await Usuario.count({ where: { rol_id: 3 } });

    const ultimosUsuariosRaw = await Usuario.findAll({
      attributes: ['id', 'nombre', 'apellido', 'email', 'fecha_creacion'],
      include: [{ model: Rol, as: 'rol', attributes: ['nombre_rol'] }],
      order: [['fecha_creacion', 'DESC']],
      limit: 5
    });

    const ultimosUsuarios = ultimosUsuariosRaw.map(u => ({
      id: u.id,
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      fecha_creacion: u.fecha_creacion,
      nombre_rol: u.rol.nombre_rol
    }));

    return res.json({
      success: true,
      stats: {
        totalUsuarios,
        totalAdmins,
        totalEmpleados,
        totalClientes
      },
      ultimosUsuarios
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// PUT /api/users/:id/rol — Cambiar rol de usuario (solo Admin)
router.put('/:id/rol', verifyToken, requirePermission('users.role.update'), async (req, res) => {
  try {
    const { id } = req.params;
    const { rol_id } = req.body;

    if (![1, 2, 3].includes(Number(rol_id))) {
      return res.status(400).json({ success: false, message: 'Rol inválido.' });
    }

    // No permitir cambiar rol del propio admin
    if (Number(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'No puedes cambiar tu propio rol.'
      });
    }

    const [updatedRows] = await Usuario.update(
      { rol_id },
      { where: { id } }
    );

    if (updatedRows === 0) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    return res.json({ success: true, message: 'Rol actualizado correctamente.' });
  } catch (error) {
    console.error('Error al cambiar rol:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// PUT /api/users/:id — Actualizar datos de cliente (Admin y Empleado)
router.put('/:id', verifyToken, requirePermission('users.update'), async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, apellido, email, telefono } = req.body;

    const user = await Usuario.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    const updates = {};
    if (nombre !== undefined) updates.nombre = String(nombre).trim();
    if (apellido !== undefined) updates.apellido = String(apellido).trim();
    if (telefono !== undefined) updates.telefono = telefono ? String(telefono).trim() : null;

    if (email !== undefined) {
      const newEmail = String(email).toLowerCase().trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newEmail)) {
        return res.status(400).json({ success: false, message: 'El formato del email no es válido.' });
      }
      const duplicado = await Usuario.findOne({ where: { email: newEmail, id: { [Op.ne]: id } } });
      if (duplicado) {
        return res.status(409).json({ success: false, message: 'Ya existe una cuenta con este email.' });
      }
      updates.email = newEmail;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No hay datos para actualizar.' });
    }

    await user.update(updates);

    return res.json({ success: true, message: 'Cliente actualizado correctamente.' });
  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// DELETE /api/users/:id — Eliminar usuario (solo Admin)
router.delete('/:id', verifyToken, requirePermission('users.delete'), async (req, res) => {
  try {
    const { id } = req.params;

    if (Number(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'No puedes eliminar tu propia cuenta.'
      });
    }

    const deletedRows = await Usuario.destroy({ where: { id } });

    if (deletedRows === 0) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    return res.json({ success: true, message: 'Usuario eliminado correctamente.' });
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

// GET /api/users/roles — Listar roles disponibles
router.get('/roles', verifyToken, async (req, res) => {
  try {
    const roles = await Rol.findAll({ order: [['id', 'ASC']] });
    return res.json({ success: true, roles });
  } catch (error) {
    console.error('Error al listar roles:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

module.exports = router;
