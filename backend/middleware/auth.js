const jwt = require('jsonwebtoken');

// JWT_SECRET es OBLIGATORIO. Sin él no se firman tokens.
// Configúralo en las variables de entorno (ver .env.example).
if (!process.env.JWT_SECRET) {
  console.error('❌ FALTA LA VARIABLE JWT_SECRET. Asigna un secreto fuerte en las variables de entorno.');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;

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

// ────────────────────────────────────────────────────────────────
// Matriz de permisos por rol
//   ADMINISTRADOR = 1 (control total)
//   EMPLEADO      = 2 (clientes: leer/actualizar, pedidos, inventario)
//   CLIENTE       = 3 (sus propios pedidos y compras)
// ────────────────────────────────────────────────────────────────
const PERMISSIONS = {
  // Usuarios / clientes (solo Administrador)
  'users.read':           [ROL_IDS.ADMINISTRADOR],
  'users.update':         [ROL_IDS.ADMINISTRADOR],
  'users.delete':         [ROL_IDS.ADMINISTRADOR],
  'users.role.update':    [ROL_IDS.ADMINISTRADOR],
  'users.stats':          [ROL_IDS.ADMINISTRADOR],
  // Pedidos
  'orders.create':        [ROL_IDS.CLIENTE, ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO],
  'orders.mine':          [ROL_IDS.CLIENTE, ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO],
  'orders.read':          [ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO],
  'orders.update':        [ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO],
  'orders.cancel':        [ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO, ROL_IDS.CLIENTE],
  // Inventario / productos
  'inventory.view':       [ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO],
  'products.stock.manage': [ROL_IDS.ADMINISTRADOR, ROL_IDS.EMPLEADO],
  'products.manage':      [ROL_IDS.ADMINISTRADOR],
  // Reportes y finanzas (solo Administrador)
  'reports.view':         [ROL_IDS.ADMINISTRADOR],
  'sales.view':           [ROL_IDS.ADMINISTRADOR],
  // Configuración del servidor
  'config.manage':        [ROL_IDS.ADMINISTRADOR]
};

// Verificar si un rol tiene un permiso (para lógica condicional)
function hasPermission(rol_id, permission) {
  const allowed = PERMISSIONS[permission];
  return !!allowed && allowed.includes(rol_id);
}

// Middleware: exigir un permiso específico de la matriz
function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'No autenticado.'
      });
    }

    if (!hasPermission(req.user.rol_id, permission)) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permiso para acceder a este recurso.'
      });
    }

    next();
  };
}

module.exports = {
  verifyToken,
  requireRole,
  requirePermission,
  hasPermission,
  generateToken,
  ROL_IDS,
  PERMISSIONS,
  JWT_SECRET
};
