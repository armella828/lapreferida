'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Tabla roles
    await queryInterface.createTable('roles', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      nombre_rol: {
        type: Sequelize.STRING,
        unique: true,
        allowNull: false
      }
    });

    // Tabla usuarios
    await queryInterface.createTable('usuarios', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      nombre: {
        type: Sequelize.STRING,
        allowNull: false
      },
      apellido: {
        type: Sequelize.STRING,
        allowNull: false
      },
      email: {
        type: Sequelize.STRING,
        unique: true,
        allowNull: false
      },
      contrasena: {
        type: Sequelize.STRING,
        allowNull: false
      },
      telefono: {
        type: Sequelize.STRING,
        allowNull: true
      },
      rol_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 3,
        references: {
          model: 'roles',
          key: 'id'
        }
      },
      fecha_creacion: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW')
      }
    });

    // Tabla productos
    await queryInterface.createTable('productos', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      nombre: {
        type: Sequelize.STRING,
        allowNull: false
      },
      descripcion: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      precio: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      stock: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      categoria: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: 'general'
      },
      imagen: {
        type: Sequelize.STRING,
        allowNull: true
      },
      activo: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      fecha_creacion: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW')
      }
    });

    // Tabla pedidos
    await queryInterface.createTable('pedidos', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      usuario_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'usuarios',
          key: 'id'
        }
      },
      estado: {
        type: Sequelize.ENUM('pendiente', 'aceptado', 'en_preparacion', 'listo', 'entregado', 'cancelado'),
        allowNull: false,
        defaultValue: 'pendiente'
      },
      total: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.0
      },
      metodo_pago: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: 'Efectivo'
      },
      tipo_entrega: {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: 'retiro'
      },
      fecha_entrega: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      hora_entrega: {
        type: Sequelize.STRING,
        allowNull: true
      },
      direccion: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      notas: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      fecha_pedido: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW')
      },
      fecha_actualizacion: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW')
      }
    });

    // Tabla detalle_pedidos
    await queryInterface.createTable('detalle_pedidos', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      pedido_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'pedidos',
          key: 'id'
        }
      },
      producto_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'productos',
          key: 'id'
        }
      },
      cantidad: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      precio_unitario: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      subtotal: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      }
    });

    // Tabla ventas
    await queryInterface.createTable('ventas', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      numero_venta: {
        type: Sequelize.STRING,
        unique: true,
        allowNull: false
      },
      cliente_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'usuarios',
          key: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      pedido_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'pedidos',
          key: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      fecha: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn('NOW')
      },
      total: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      metodo_pago: {
        type: Sequelize.STRING,
        allowNull: false
      },
      estado_pago: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'Completado'
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ventas');
    await queryInterface.dropTable('detalle_pedidos');
    await queryInterface.dropTable('pedidos');
    await queryInterface.dropTable('productos');
    await queryInterface.dropTable('usuarios');
    await queryInterface.dropTable('roles');
  }
};
