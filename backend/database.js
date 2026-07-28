const { Sequelize, DataTypes, Op } = require('sequelize');
const bcrypt = require('bcryptjs');

// Configuración de la conexión a PostgreSQL
let sequelize;

if (process.env.DATABASE_URL) {
  // Conexión para Neon o servicios en la nube usando URL
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false // Necesario para Neon PostgreSQL
      }
    }
  });
} else {
  // Conexión local usando variables individuales (pgAdmin/Local)
  sequelize = new Sequelize(
    process.env.POSTGRES_DB || 'la_preferida',
    process.env.POSTGRES_USER || 'postgres',
    process.env.POSTGRES_PASSWORD || 'password',
    {
      host: process.env.POSTGRES_HOST || 'localhost',
      port: process.env.POSTGRES_PORT || 5432,
      dialect: 'postgres',
      logging: false, // Desactivar log SQL
    }
  );
}

// ─────────────────────────────────────────────────
//  MODELOS SPRINT 1 (NO MODIFICAR)
// ─────────────────────────────────────────────────

// Definir modelo Roles
const Rol = sequelize.define('Roles', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre_rol: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
  }
}, {
  tableName: 'roles',
  timestamps: false,
});

// Definir modelo Usuarios
const Usuario = sequelize.define('Usuarios', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  apellido: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
    validate: {
      isEmail: true
    }
  },
  contrasena: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  telefono: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  rol_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3, // Cliente por defecto
    references: {
      model: Rol,
      key: 'id'
    }
  },
  fecha_creacion: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW
  }
}, {
  tableName: 'usuarios',
  timestamps: false,
});

// Relaciones Rol ↔ Usuario
Rol.hasMany(Usuario, {
  foreignKey: 'rol_id',
  as: 'usuarios'
});
Usuario.belongsTo(Rol, {
  foreignKey: 'rol_id',
  as: 'rol'
});

// ─────────────────────────────────────────────────
//  MODELOS SPRINT 4 (NUEVOS)
// ─────────────────────────────────────────────────

// Modelo Productos
const Producto = sequelize.define('Productos', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  descripcion: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  precio: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  categoria: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'general',
  },
  imagen: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  fecha_creacion: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW,
  }
}, {
  tableName: 'productos',
  timestamps: false,
});

// Modelo Pedidos
const Pedido = sequelize.define('Pedidos', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  usuario_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Usuario, key: 'id' }
  },
  estado: {
    type: DataTypes.ENUM('pendiente', 'aceptado', 'en_preparacion', 'listo', 'entregado', 'cancelado'),
    allowNull: false,
    defaultValue: 'pendiente',
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  metodo_pago: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'efectivo',
  },
  notas: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  fecha_pedido: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW,
  },
  fecha_actualizacion: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW,
  }
}, {
  tableName: 'pedidos',
  timestamps: false,
});

// Modelo DetallePedidos
const DetallePedido = sequelize.define('DetallePedidos', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  pedido_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Pedido, key: 'id' }
  },
  producto_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Producto, key: 'id' }
  },
  cantidad: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
  },
  precio_unitario: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  }
}, {
  tableName: 'detalle_pedidos',
  timestamps: false,
});

// Modelo Ventas
const Venta = sequelize.define('Ventas', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  numero_venta: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  cliente_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Usuario, key: 'id' }
  },
  pedido_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Pedido, key: 'id' }
  },
  fecha: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW,
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  metodo_pago: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  estado_pago: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'Completado',
  }
}, {
  tableName: 'ventas',
  timestamps: false,
});

// ── Relaciones Sprint 4 ──
Usuario.hasMany(Pedido, { foreignKey: 'usuario_id', as: 'pedidos' });
Pedido.belongsTo(Usuario, { foreignKey: 'usuario_id', as: 'cliente' });

Pedido.hasMany(DetallePedido, { foreignKey: 'pedido_id', as: 'detalles' });
DetallePedido.belongsTo(Pedido, { foreignKey: 'pedido_id', as: 'pedido' });

Producto.hasMany(DetallePedido, { foreignKey: 'producto_id', as: 'detalles' });
DetallePedido.belongsTo(Producto, { foreignKey: 'producto_id', as: 'producto' });

Venta.belongsTo(Usuario, { foreignKey: 'cliente_id', as: 'cliente' });
Venta.belongsTo(Pedido, { foreignKey: 'pedido_id', as: 'pedido' });
Usuario.hasMany(Venta, { foreignKey: 'cliente_id', as: 'ventas' });
Pedido.hasOne(Venta, { foreignKey: 'pedido_id', as: 'venta' });

// ─────────────────────────────────────────────────
//  INICIALIZACIÓN
// ─────────────────────────────────────────────────
async function initializeDatabase() {
  try {
    // Autenticar la conexión
    await sequelize.authenticate();
    console.log('✅ Conexión a PostgreSQL establecida correctamente.');

    // Sincronizar modelos (Crea las tablas si no existen)
    await sequelize.sync();
    console.log('✅ Tablas sincronizadas con PostgreSQL.');

    // Insertar roles iniciales
    const rolesData = [
      { id: 1, nombre_rol: 'Administrador' },
      { id: 2, nombre_rol: 'Empleado' },
      { id: 3, nombre_rol: 'Cliente' },
    ];
    for (const rol of rolesData) {
      await Rol.findOrCreate({ where: { id: rol.id }, defaults: rol });
    }

    // Crear usuario administrador por defecto
    const adminEmail = 'admin@lapreferida.com';
    const adminExists = await Usuario.findOne({ where: { email: adminEmail } });

    if (!adminExists) {
      const hashedPassword = bcrypt.hashSync('Admin123!', 12);
      await Usuario.create({
        nombre: 'Admin',
        apellido: 'La Preferida',
        email: adminEmail,
        contrasena: hashedPassword,
        telefono: '0000-0000',
        rol_id: 1 // Administrador
      });
      console.log('✅ Admin creado: admin@lapreferida.com / Admin123!');
    }

    // Crear empleado de ejemplo
    const empleadoEmail = 'empleado@lapreferida.com';
    const empleadoExists = await Usuario.findOne({ where: { email: empleadoEmail } });
    if (!empleadoExists) {
      const hashedPassword = bcrypt.hashSync('Empleado123!', 12);
      await Usuario.create({
        nombre: 'Carlos',
        apellido: 'Panadero',
        email: empleadoEmail,
        contrasena: hashedPassword,
        telefono: '9999-1234',
        rol_id: 2
      });
      console.log('✅ Empleado creado: empleado@lapreferida.com / Empleado123!');
    }

    // ── Seed de Productos (Sprint 4) ──
    const productosCount = await Producto.count();
    if (productosCount === 0) {
      const productosData = [
        { nombre: 'Pan Dulce', descripcion: 'Suaves y esponjosos, horneados cada mañana. Textura tierna y sabor dulce irresistible.', precio: 1.50, stock: 50, categoria: 'pan-dulce', imagen: '/img/pan_dulce.png' },
        { nombre: 'Pan Panchito', descripcion: 'Pan alargado con corteza dorada y miga suave. Perfecto para acompañar cualquier comida.', precio: 1.00, stock: 40, categoria: 'pan-salado', imagen: '/img/pan_panchito.jpg' },
        { nombre: 'Sobadito', descripcion: 'Pan rústico sobado a mano, con corteza crujiente y miga esponjosa de sabor inigualable.', precio: 1.25, stock: 5, categoria: 'artesanal', imagen: '/img/sobadito.jpg' },
        { nombre: 'Espiral de Canela', descripcion: 'Rollo de pan dulce en espiral con relleno de canela y azúcar. Crujiente por fuera, suave por dentro.', precio: 2.00, stock: 30, categoria: 'reposteria', imagen: '/img/espiral.jpg' },
        { nombre: 'Pan Sobadito', descripcion: 'Redondo, brillante y con corteza suave. Nuestro pan sobadito clásico que nunca falla.', precio: 1.00, stock: 3, categoria: 'pan-salado', imagen: '/img/pan_sobadito.png' },
        { nombre: 'Torta de Chocolate', descripcion: 'Húmeda torta de chocolate con cobertura cremosa. Perfecta para celebraciones especiales.', precio: 18.00, stock: 8, categoria: 'reposteria', imagen: null },
        { nombre: 'Croissant', descripcion: 'Hojaldrado y mantequilloso, de la tradición francesa. Crujiente por fuera y suave por dentro.', precio: 2.50, stock: 0, categoria: 'artesanal', imagen: null },
        { nombre: 'Cheesecake', descripcion: 'Cremoso pastel de queso con base de galleta y coulis de fresa. Una delicia irresistible.', precio: 4.00, stock: 12, categoria: 'reposteria', imagen: null },
      ];
      await Producto.bulkCreate(productosData);
      console.log('✅ Productos de ejemplo creados.');
    }

  } catch (error) {
    console.error('❌ Error al inicializar la base de datos:', error);
    throw error;
  }
}

module.exports = { sequelize, Rol, Usuario, Producto, Pedido, DetallePedido, Venta, Op, initializeDatabase };
