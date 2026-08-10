/**
 * Script de migración: inserta Pan Miga, Pan Especial, Cuerno Negro y Cuerno Harina
 * Uso: node migrate_nuevos_productos.js
 */
require('dotenv').config();
const { sequelize, Producto, initializeDatabase } = require('./database');

const nuevosProductos = [
  {
    nombre: 'Pan Miga',
    descripcion: 'Pan redondo cubierto de sémola, con corteza dorada y miga suave. Ideal para sándwiches y acompañamientos.',
    precio: 1.20,
    stock: 60,
    categoria: 'pan-salado',
    imagen: '/img/pan_miga.png',
    activo: true
  },
  {
    nombre: 'Pan Especial',
    descripcion: 'Galleta artesanal en forma de rombo, crujiente y sabrosa. Perfecta para picar o acompañar con queso y embutidos.',
    precio: 1.50,
    stock: 80,
    categoria: 'artesanal',
    imagen: '/img/pan_especial.png',
    activo: true
  },
  {
    nombre: 'Cuerno Negro',
    descripcion: 'Cuerno de pan con cobertura de ajonjolí negro, de corteza oscura y crujiente. Sabor intenso y textura única.',
    precio: 1.75,
    stock: 45,
    categoria: 'pan-salado',
    imagen: '/img/cuerno_negro.png',
    activo: true
  },
  {
    nombre: 'Pan Harina',
    descripcion: 'Cuerno artesanal espolvoreado con harina, de corteza rústica y miga esponjosa.',
    precio: 1.50,
    stock: 50,
    categoria: 'artesanal',
    imagen: '/img/cuerno_harina.png',
    activo: true
  },
  {
    nombre: 'brownie de chocolate',
    descripcion: 'Deliciosos brownies de chocolate recién horneados.',
    precio: 8.00,
    stock: 30,
    categoria: 'reposteria',
    imagen: '/img/muffins_chocolate.jpg',
    activo: true
  },
  {
    nombre: 'queque de chocolate con chispas',
    descripcion: 'Esponjosa rosca de chocolate bañada en crema de fudge artesanal y chispas de chocolate crujientes.',
    precio: 45.00,
    stock: 12,
    categoria: 'reposteria',
    imagen: '/img/queque_chocolate.jpg',
    activo: true
  },
  {
    nombre: 'torta de moka',
    descripcion: 'Torta alta de celebración decorada con acabado degradado rosa, finos detalles en pan de oro y rosas frescas.',
    precio: 180.00,
    stock: 5,
    categoria: 'reposteria',
    imagen: '/img/torta_elegante.png',
    activo: true
  }
];

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a PostgreSQL.');

    // Remove old names to prevent duplicates if necessary
    await Producto.destroy({ where: { nombre: ['Muffins de Chocolate', 'Queque de Chocolate Especial', 'Roles de Canela Artesanales', 'Torta Elegante Festejo'] } });

    for (const prod of nuevosProductos) {
      const [instance, created] = await Producto.findOrCreate({
        where: { nombre: prod.nombre },
        defaults: prod
      });

      if (created) {
        console.log(`✅ Producto creado: ${prod.nombre} (ID: ${instance.id})`);
      } else {
        // Actualizar imagen si no tiene
        if (!instance.imagen) {
          await instance.update({ imagen: prod.imagen });
          console.log(`🔄 Imagen actualizada: ${prod.nombre}`);
        } else {
          console.log(`ℹ️  Ya existe: ${prod.nombre} (ID: ${instance.id})`);
        }
      }
    }

    console.log('\n✅ Migración completada.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error en migración:', err);
    process.exit(1);
  }
})();
