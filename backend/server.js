require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initializeDatabase } = require('./database');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// ── Validación de variables críticas ────────────────────────────
if (isProduction && !process.env.DATABASE_URL) {
  console.error('❌ FALTA LA VARIABLE DATABASE_URL.');
  console.error('   Configúrala en Render con la URL de conexión de Neon (ver DEPLOY.md).');
  process.exit(1);
}

// ── Seguridad básica ────────────────────────────────────────────
app.set('trust proxy', 1); // Render y proxies: IP real para rate-limit

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://cdn.socket.io', 'https://cdnjs.cloudflare.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://nominatim.openstreetmap.org', 'wss:', 'ws:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      upgradeInsecureRequests: []
    }
  }
}));

// ── CORS ────────────────────────────────────────────────────────
// Frontend (Vercel) y Backend (Render) están en dominios distintos.
// Se configura mediante CORS_ORIGIN (separados por coma).
// En desarrollo: CORS_ORIGIN=http://localhost:5173
// En producción: CORS_ORIGIN=https://tu-frontend.vercel.app
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
  : [];

const corsOptions = {
  origin: allowedOrigins.length
    ? (origin, callback) => {
        // Permitir peticiones sin origin (curl, Postman, etc.)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error(`CORS: origen no permitido: ${origin}`));
      }
    : isProduction
      ? false   // producción sin CORS_ORIGIN: solo mismo origen
      : true,   // dev sin CORS_ORIGIN: todo permitido (fallback seguro)
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: false
};

app.use(cors(corsOptions));

// ── Rate limiting en la API ─────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.' }
});
app.use('/api', apiLimiter);

// ── Middlewares globales ───────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Socket.IO ──────────────────────────────────────────────────
const io = new Server(server, {
  cors: corsOptions
});

// Exponer io para que las rutas puedan emitir eventos
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`🔌 Socket conectado: ${socket.id}`);

  // El cliente se une a su sala según su rol y su ID
  socket.on('join', ({ rol_id, user_id }) => {
    if (rol_id === 1) socket.join('admin');
    if (rol_id === 2) socket.join('empleados');
    if (rol_id === 3) socket.join(`cliente-${user_id}`);
    console.log(`   → usuario ${user_id} (rol ${rol_id}) unido a sala`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Socket desconectado: ${socket.id}`);
  });
});

// ── Rutas de la API ────────────────────────────────────────────
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/users',   require('./routes/users'));
app.use('/api/productos', require('./routes/productos'));
app.use('/api/pedidos', require('./routes/pedidos'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reportes', require('./routes/reportes'));
app.use('/api/ventas',  require('./routes/ventas'));
app.use('/api/backup',  require('./routes/backup'));
app.use('/api/descuentos', require('./routes/descuentos'));
app.use('/api/analytics', require('./routes/analytics'));

// ── Ruta de estado del servidor ───────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '🥖 La Preferida API está funcionando correctamente.',
    environment: isProduction ? 'production' : 'development',
    timestamp: new Date().toISOString()
  });
});

// ── Servir el frontend en producción ───────────────────────────
const frontendDist = path.join(__dirname, '../frontend/dist');
const frontendPublic = path.join(__dirname, '../frontend/public');

// Servir archivos estáticos del build (dist) y assets directos (public/img, css, js)
const staticOptions = {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  }
};
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist, staticOptions));
}
if (fs.existsSync(frontendPublic)) {
  app.use(express.static(frontendPublic, staticOptions));
}

if (fs.existsSync(frontendDist)) {
  // Fallback: cualquier ruta que no sea de la API ni de Socket.IO
  // devuelve el index.html del frontend.
  app.get(/^\/(?!api|socket\.io).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  console.log('ℹ️  No se encontró el build del frontend (frontend/dist).');
  console.log('   Ejecuta "npm run build" para generar el frontend. La API sigue disponible.');
}

// ── Inicializar base de datos y arrancar servidor ─────────────
async function startServer() {
  try {
    await initializeDatabase();

    server.listen(PORT, () => {
      console.log('');
      console.log('🥖 ══════════════════════════════════════════════');
      console.log('   LA PREFERIDA - Panadería & Repostería');
      console.log(`   Sistema de Gestión — ${isProduction ? 'PRODUCCIÓN' : 'Desarrollo'}`);
      console.log('══════════════════════════════════════════════════');
      console.log(`🌐 Servidor:   http://localhost:${PORT}`);
      console.log(`🔌 Socket.IO:  activo`);
      console.log(`🗄  Base de datos: PostgreSQL (${process.env.DATABASE_URL ? 'Neon/nube' : 'local'})`);
      console.log('══════════════════════════════════════════════════');
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

startServer();
