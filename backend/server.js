require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const { initializeDatabase } = require('./database');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// ── Socket.IO ──────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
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

// ── Middlewares globales ───────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Rutas de la API — Sprint 1 (NO MODIFICAR) ────────────────
const authRoutes  = require('./routes/auth');
const usersRoutes = require('./routes/users');
app.use('/api/auth',  authRoutes);
app.use('/api/users', usersRoutes);

// ── Rutas de la API — Sprint 4 (NUEVAS) ──────────────────────
const productosRoutes  = require('./routes/productos');
const pedidosRoutes    = require('./routes/pedidos');
const dashboardRoutes  = require('./routes/dashboard');
const reportesRoutes   = require('./routes/reportes');

app.use('/api/productos',  productosRoutes);
app.use('/api/pedidos',    pedidosRoutes);
app.use('/api/dashboard',  dashboardRoutes);
app.use('/api/reportes', require('./routes/reportes'));
app.use('/api/ventas', require('./routes/ventas')); // Sprint 5

// ── Ruta de estado del servidor ───────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '🥖 La Preferida API está funcionando correctamente.',
    timestamp: new Date().toISOString()
  });
});

// ── Inicializar base de datos y arrancar servidor ─────────────
async function startServer() {
  try {
    await initializeDatabase();

    server.listen(PORT, () => {
      console.log('');
      console.log('🥖 ══════════════════════════════════════════════');
      console.log('   LA PREFERIDA - Panadería & Repostería');
      console.log('   Sistema de Gestión v4.0 — Sprint 4');
      console.log('══════════════════════════════════════════════════');
      console.log(`🌐 Servidor:   http://localhost:${PORT}`);
      console.log(`🔌 Socket.IO:  activo`);
      console.log(`🔑 Admin:      admin@lapreferida.com / Admin123!`);
      console.log(`👷 Empleado:   empleado@lapreferida.com / Empleado123!`);
      console.log('══════════════════════════════════════════════════');
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

startServer();
