const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'lapreferida_secret_key_2024_panaderia';

// Middleware: verificar token JWT
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Acceso denegado. Token no proporcionado.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: 'Token inválido o expirado.'
    });
  }
}

// Middleware: verificar rol específico
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'No autenticado.'
      });
    }

    if (!roles.includes(req.user.rol_id)) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para acceder a este recurso.'
      });
    }

    next();
  };
}

// Generar token JWT
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      nombre: user.nombre,
      apellido: user.apellido,
      rol_id: user.rol_id,
      nombre_rol: user.nombre_rol
    },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
}

const ROL_IDS = {
  ADMINISTRADOR: 1,
  EMPLEADO: 2,
  CLIENTE: 3
};

module.exports = { verifyToken, requireRole, generateToken, ROL_IDS, JWT_SECRET };
