const { Sequelize, DataTypes, Op } = require('sequelize');
const bcrypt = require('bcryptjs');

// Configuración de la conexión a PostgreSQL
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

// SSL activo por defecto en producción (Neon) o si PGSSL=true
const sslEnabled = process.env.PGSSL ? process.env.PGSSL === 'true' : isProduction;

let sequelize;

if (process.env.DATABASE_URL) {
  // Conexión para Neon o servicios en la nube usando URL
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: sslEnabled ? {
      ssl: {
        require: true,
        rejectUnauthorized: false // Necesario para Neon PostgreSQL
      }
    } : {}
  });
} else {
  // Conexión local usando variables individuales (pgAdmin/Local)
  sequelize = new Sequelize(
    process.env.POSTGRES_DB || 'la_preferida',
    process.env.POSTGRES_USER || 'postgres',
    process.env.POSTGRES_PASSWORD || '',
    {
      host: process.env.POSTGRES_HOST || 'localhost',
      port: process.env.POSTGRES_PORT || 5432,
      dialect: 'postgres',
      logging: false, // Desactivar log SQL
      dialectOptions: sslEnabled ? {
        ssl: {
          require: true,
          rejectUnauthorized: false
        }
      } : {}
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
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  descuento: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  codigo_descuento: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  descuento_cupon: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  metodo_pago: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'efectivo',
  },
  tipo_entrega: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'retiro',
  },
  fecha_entrega: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  hora_entrega: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  direccion: {
    type: DataTypes.TEXT,
    allowNull: true,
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
    references: { model: Usuario, key: 'id', onDelete: 'CASCADE' }
  },
  pedido_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Pedido, key: 'id', onDelete: 'CASCADE' }
  },
  fecha: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW,
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  descuento: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
  },
  codigo_descuento: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  descuento_cupon: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00,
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

const Descuento = sequelize.define('Descuentos', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  codigo: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  porcentaje: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  max_usos: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  usos: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  fecha_expiracion: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  fecha_creacion: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW,
  }
}, {
  tableName: 'descuentos',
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

    if (isProduction) {
      // ── PRODUCCIÓN ─────────────────────────────────────────────
      // El esquema de la base de datos se gestiona con migraciones:
      //   npm run db:migrate
      // En producción NO se ejecuta sync() ni ALTERs automáticos
      // para evitar cambios peligrosos en cada arranque.
      console.log('ℹ️  Modo producción: esquema gestionado por migraciones (npm run db:migrate).');
    } else {
      // ── DESARROLLO ─────────────────────────────────────────────
      // Sincronizar modelos (Crea las tablas si no existen)
      await sequelize.sync();
      console.log('✅ Tablas sincronizadas con PostgreSQL (desarrollo).');

      // ── Sprint 5: migraciones seguras (solo si no existen) ──────────────
      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS metodo_pago VARCHAR(50) DEFAULT 'Efectivo';
      `).catch(() => {}); // IF NOT EXISTS evita el error si ya existe

      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS tipo_entrega VARCHAR(20) DEFAULT 'retiro';
      `).catch(() => {});

      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS fecha_entrega DATE;
      `).catch(() => {});

      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS hora_entrega VARCHAR(50);
      `).catch(() => {});

      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS direccion TEXT;
      `).catch(() => {});

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS ventas (
          id SERIAL PRIMARY KEY,
          numero_venta VARCHAR(50) UNIQUE NOT NULL,
          cliente_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
          pedido_id  INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
          fecha      TIMESTAMP DEFAULT NOW(),
          total      DECIMAL(10,2) NOT NULL,
          metodo_pago VARCHAR(50) NOT NULL,
          estado_pago VARCHAR(50) NOT NULL DEFAULT 'Completado'
        );
      `).catch(() => {});

      // sequelize.sync() crea la tabla antes que el CREATE TABLE, por lo que
      // se aplican los constraints ON DELETE CASCADE sobre la tabla existente
      await sequelize.query(`
        ALTER TABLE ventas DROP CONSTRAINT IF EXISTS ventas_cliente_id_fkey;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas ADD CONSTRAINT ventas_cliente_id_fkey
          FOREIGN KEY (cliente_id) REFERENCES usuarios(id) ON DELETE CASCADE ON UPDATE CASCADE;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas DROP CONSTRAINT IF EXISTS ventas_pedido_id_fkey;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas ADD CONSTRAINT ventas_pedido_id_fkey
          FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE ON UPDATE CASCADE;
      `).catch(() => {});
      // Descuento de primera compra
      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2) NOT NULL DEFAULT 0;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS descuento DECIMAL(10,2) NOT NULL DEFAULT 0;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2) NOT NULL DEFAULT 0;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas ADD COLUMN IF NOT EXISTS descuento DECIMAL(10,2) NOT NULL DEFAULT 0;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS codigo_descuento VARCHAR(50);
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS descuento_cupon DECIMAL(10,2) NOT NULL DEFAULT 0;
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas ADD COLUMN IF NOT EXISTS codigo_descuento VARCHAR(50);
      `).catch(() => {});
      await sequelize.query(`
        ALTER TABLE ventas ADD COLUMN IF NOT EXISTS descuento_cupon DECIMAL(10,2) NOT NULL DEFAULT 0;
      `).catch(() => {});
      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS descuentos (
          id SERIAL PRIMARY KEY,
          codigo VARCHAR(50) UNIQUE NOT NULL,
          porcentaje DECIMAL(5,2) NOT NULL,
          activo BOOLEAN NOT NULL DEFAULT TRUE,
          max_usos INTEGER NOT NULL DEFAULT 0,
          usos INTEGER NOT NULL DEFAULT 0,
          fecha_expiracion DATE,
          fecha_creacion TIMESTAMP DEFAULT NOW()
        );
      `).catch(() => {});
      console.log('✅ Migraciones Sprint 5 aplicadas (desarrollo).');
    }

    // ── Migración: nuevos productos con imágenes reales ──────────────────
    const productosNuevos = [
      { nombre: 'Pan Miga', descripcion: 'Pan redondo cubierto de sémola, con corteza dorada y miga suave. Ideal para sándwiches y acompañamientos.', precio: 1.20, stock: 60, categoria: 'pan-salado', imagen: '/img/pan_miga.png', activo: true },
      { nombre: 'Pan Especial', descripcion: 'Galleta artesanal en forma de rombo, crujiente y sabrosa. Perfecta para picar o acompañar con queso y embutidos.', precio: 1.50, stock: 80, categoria: 'artesanal', imagen: '/img/pan_especial.png', activo: true },
      { nombre: 'Cuerno Negro', descripcion: 'Cuerno de pan con cobertura de ajonjolí negro, de corteza oscura y crujiente. Sabor intenso y textura única.', precio: 1.75, stock: 45, categoria: 'pan-salado', imagen: '/img/cuerno_negro.png', activo: true },
      { nombre: 'Cuerno Harina', descripcion: 'Cuerno artesanal espolvoreado con harina, de corteza rústica y miga esponjosa. Tradición panadera en cada bocado.', precio: 1.50, stock: 50, categoria: 'artesanal', imagen: '/img/cuerno_harina.png', activo: true },
      { nombre: 'brownie de chocolate', descripcion: 'Deliciosos brownies de chocolate recién horneados.', precio: 8.00, stock: 30, categoria: 'reposteria', imagen: '/img/muffins_chocolate.jpg', activo: true },
      { nombre: 'queque de chocolate con chispas', descripcion: 'Esponjosa rosca de chocolate bañada en crema de fudge artesanal y chispas de chocolate crujientes.', precio: 45.00, stock: 12, categoria: 'reposteria', imagen: '/img/queque_chocolate.jpg', activo: true },
      { nombre: 'torta de moka', descripcion: 'Torta alta de celebración decorada con acabado degradado rosa, finos detalles en pan de oro y rosas frescas.', precio: 180.00, stock: 5, categoria: 'reposteria', imagen: '/img/torta_elegante.png', activo: true },
    ];
    for (const prod of productosNuevos) {
      const [instance, created] = await Producto.findOrCreate({ where: { nombre: prod.nombre }, defaults: prod });
      if (created) console.log(`✅ Producto creado: ${prod.nombre}`);
      else if (!instance.imagen) await instance.update({ imagen: prod.imagen });
    }

    // Insertar roles iniciales
    const rolesData = [
      { id: 1, nombre_rol: 'Administrador' },
      { id: 2, nombre_rol: 'Empleado' },
      { id: 3, nombre_rol: 'Cliente' },
    ];
    for (const rol of rolesData) {
      await Rol.findOrCreate({ where: { id: rol.id }, defaults: rol });
    }

    // ── Usuario administrador inicial ──────────────────────────
    // En PRODUCCIÓN solo se crea si se definen SEED_ADMIN_EMAIL y
    // SEED_ADMIN_PASSWORD en las variables de entorno (nunca credenciales
    // predecibles por defecto).
    const seedAdminEmail = process.env.SEED_ADMIN_EMAIL;
    const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;

    if (seedAdminEmail && seedAdminPassword) {
      const adminExists = await Usuario.findOne({ where: { email: seedAdminEmail.toLowerCase().trim() } });
      if (!adminExists) {
        const hashedPassword = bcrypt.hashSync(seedAdminPassword, 12);
        await Usuario.create({
          nombre: 'Admin',
          apellido: 'La Preferida',
          email: seedAdminEmail.toLowerCase().trim(),
          contrasena: hashedPassword,
          telefono: '0000-0000',
          rol_id: 1 // Administrador
        });
        console.log('✅ Usuario administrador inicial creado.');
      }
    } else {
      console.log('ℹ️  No se creó usuario administrador: define SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD para crearlo.');
    }

    // ── Solo desarrollo: usuarios de prueba ────────────────────
    if (!isProduction) {
      // Crear usuario administrador de prueba (solo local)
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
      }

      // Crear empleado de ejemplo (solo local)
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
      }

      // Crear usuario por defecto "Público General" (solo local)
      const mostradorEmail = 'mostrador@lapreferida.com';
      const mostradorExists = await Usuario.findOne({ where: { email: mostradorEmail } });
      if (!mostradorExists) {
        const hashedPassword = bcrypt.hashSync('mostrador123', 12);
        await Usuario.create({
          nombre: 'Público',
          apellido: 'General',
          email: mostradorEmail,
          contrasena: hashedPassword,
          telefono: '0000-0000',
          rol_id: 3
        });
      }
    }

    // ── Seed de Productos (Sprint 4) ──
    const productosCount = await Producto.count();
    if (productosCount === 0) {
      const productosData = [
        { nombre: 'Pan Dulce', descripcion: 'Suaves y esponjosos, horneados cada mañana. Textura tierna y sabor dulce irresistible.', precio: 1.50, stock: 50, categoria: 'pan-dulce', imagen: '/img/pan_dulce.png' },
        { nombre: 'Pan Panchito', descripcion: 'Pan alargado con corteza dorada y miga suave. Perfecto para acompañar cualquier comida.', precio: 1.00, stock: 40, categoria: 'pan-salado', imagen: '/img/pan_panchito.jpg' },
        { nombre: 'Sobadito', descripcion: 'Pan rústico sobado a mano, con corteza crujiente y miga esponjosa de sabor inigualable.', precio: 1.25, stock: 5, categoria: 'artesanal', imagen: '/img/sobadito.jpg' },
        { nombre: 'Espiral de Canela', descripcion: 'Rollo de pan dulce en espiral con relleno de canela y azúcar. Crujiente por fuera, suave por dentro.', precio: 2.00, stock: 30, categoria: 'reposteria', imagen: '/img/espiral.jpg' },
        { nombre: 'Pan de Leche', descripcion: 'Redondo, brillante y con corteza suave. Nuestro pan de leche clásico que nunca falla.', precio: 1.00, stock: 3, categoria: 'pan-salado', imagen: '/img/pan_sobadito.png' },
        { nombre: 'Torta de Chocolate', descripcion: 'Húmeda torta de chocolate con cobertura cremosa. Perfecta para celebraciones especiales.', precio: 250.00, stock: 8, categoria: 'reposteria', imagen: '/img/torta_chocolate.png' },
        { nombre: 'Croissant', descripcion: 'Hojaldrado y mantequilloso, de la tradición francesa. Crujiente por fuera y suave por dentro.', precio: 2.50, stock: 15, categoria: 'artesanal', imagen: '/img/croissant.png' },
        { nombre: 'Cheesecake', descripcion: 'Cremoso pastel de queso con base de galleta y coulis de fresa. Una delicia irresistible.', precio: 4.00, stock: 12, categoria: 'reposteria', imagen: '/img/cheesecake.png' },
        { nombre: 'Pan Miga', descripcion: 'Pan redondo cubierto de sémola, con corteza dorada y miga suave. Ideal para sándwiches y acompañamientos.', precio: 1.20, stock: 60, categoria: 'pan-salado', imagen: '/img/pan_miga.png' },
        { nombre: 'Pan Especial', descripcion: 'Galleta artesanal en forma de rombo, crujiente y sabrosa. Perfecta para picar o acompañar con queso y embutidos.', precio: 1.50, stock: 80, categoria: 'artesanal', imagen: '/img/pan_especial.png' },
        { nombre: 'Cuerno Negro', descripcion: 'Cuerno de pan con cobertura de ajonjolí negro, de corteza oscura y crujiente. Sabor intenso y textura única.', precio: 1.75, stock: 45, categoria: 'pan-salado', imagen: '/img/cuerno_negro.png' },
        { nombre: 'Cuerno Harina', descripcion: 'Cuerno artesanal espolvoreado con harina, de corteza rústica y miga esponjosa. Tradición panadera en cada bocado.', precio: 1.50, stock: 50, categoria: 'artesanal', imagen: '/img/cuerno_harina.png' },
        { nombre: 'Cupcakes', descripcion: 'Deliciosos panquecitos decorados con crema batida y chispas de colores.', precio: 3.00, stock: 25, categoria: 'reposteria', imagen: '/img/cupcakes.png' },
        { nombre: 'Donas Glaseadas', descripcion: 'Donas suaves e esponjosas cubiertas con variedad de glaseados y coberturas.', precio: 2.50, stock: 30, categoria: 'reposteria', imagen: '/img/donuts.png' },
        { nombre: 'Pan Artesanal', descripcion: 'Pan rústico horneado en piso de piedra con masa madre y larga fermentación.', precio: 3.50, stock: 20, categoria: 'artesanal', imagen: '/img/pan_artesanal.png' },
      ];
      await Producto.bulkCreate(productosData);
      console.log('✅ Productos de ejemplo creados.');
    }

  } catch (error) {
    console.error('❌ Error al inicializar la base de datos:', error);
    throw error;
  }
}

module.exports = { sequelize, Rol, Usuario, Producto, Pedido, DetallePedido, Venta, Descuento, Op, initializeDatabase };
