const express = require('express');
const bcrypt = require('bcryptjs');
const { Usuario, Rol } = require('../database');
const { generateToken, verifyToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { nombre, apellido, email, contrasena, telefono, rol_id } = req.body;

    // Validaciones básicas
    if (!nombre || !apellido || !email || !contrasena) {
      return res.status(400).json({
        success: false,
        message: 'Nombre, apellido, email y contraseña son requeridos.'
      });
    }

    if (contrasena.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'El formato del email no es válido.'
      });
    }

    // Verificar si el email ya existe
    const existingUser = await Usuario.findOne({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Ya existe una cuenta con este email.'
      });
    }

    // Encriptar contraseña
    const hashedPassword = bcrypt.hashSync(contrasena, 12);

    // En el registro público solo se permite el rol Cliente (3).
    // Empleado (2) y Administrador (1) solo se asignan desde el panel de administración.
    const finalRolId = 3;

    // Insertar usuario
    const newUser = await Usuario.create({
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      email: email.toLowerCase().trim(),
      contrasena: hashedPassword,
      telefono: telefono ? telefono.trim() : null,
      rol_id: finalRolId
    });

    // Obtener usuario con la relación de Rol
    const userWithRole = await Usuario.findByPk(newUser.id, {
      include: [{ model: Rol, as: 'rol', attributes: ['nombre_rol'] }]
    });

    // Construir el objeto para el token y la respuesta
    const userData = {
      id: userWithRole.id,
      nombre: userWithRole.nombre,
      apellido: userWithRole.apellido,
      email: userWithRole.email,
      telefono: userWithRole.telefono,
      rol_id: userWithRole.rol_id,
      nombre_rol: userWithRole.rol.nombre_rol,
      fecha_creacion: userWithRole.fecha_creacion
    };

    const token = generateToken(userData);

    return res.status(201).json({
      success: true,
      message: '¡Cuenta creada exitosamente! Bienvenido a La Preferida.',
      token,
      user: userData
    });
  } catch (error) {
    console.error('Error en registro:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor.'
    });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, contrasena } = req.body;

    if (!email || !contrasena) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos.'
      });
    }

    // Buscar usuario con su rol
    const user = await Usuario.findOne({
      where: { email: email.toLowerCase().trim() },
      include: [{ model: Rol, as: 'rol', attributes: ['nombre_rol'] }]
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email o contraseña incorrectos.'
      });
    }

    // Verificar contraseña
    const passwordValid = bcrypt.compareSync(contrasena, user.contrasena);
    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email o contraseña incorrectos.'
      });
    }

    const userData = {
      id: user.id,
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      telefono: user.telefono,
      rol_id: user.rol_id,
      nombre_rol: user.rol.nombre_rol,
      fecha_creacion: user.fecha_creacion
    };

    const token = generateToken(userData);

    return res.status(200).json({
      success: true,
      message: `¡Bienvenido de vuelta, ${user.nombre}!`,
      token,
      user: userData
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor.'
    });
  }
});

// GET /api/auth/me — datos del usuario autenticado
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await Usuario.findByPk(req.user.id, {
      attributes: { exclude: ['contrasena'] },
      include: [{ model: Rol, as: 'rol', attributes: ['nombre_rol'] }]
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    const userData = {
      id: user.id,
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      telefono: user.telefono,
      rol_id: user.rol_id,
      nombre_rol: user.rol.nombre_rol,
      fecha_creacion: user.fecha_creacion
    };

    return res.json({ success: true, user: userData });
  } catch (error) {
    console.error('Error en /me:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

module.exports = router;
