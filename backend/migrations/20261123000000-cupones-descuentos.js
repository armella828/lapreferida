'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('descuentos', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      codigo: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true
      },
      porcentaje: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false
      },
      activo: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      max_usos: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      usos: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      fecha_expiracion: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      fecha_creacion: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      }
    });

    await queryInterface.addColumn('pedidos', 'codigo_descuento', {
      type: Sequelize.STRING(50),
      allowNull: true
    });
    await queryInterface.addColumn('pedidos', 'descuento_cupon', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    });
    await queryInterface.addColumn('ventas', 'codigo_descuento', {
      type: Sequelize.STRING(50),
      allowNull: true
    });
    await queryInterface.addColumn('ventas', 'descuento_cupon', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('ventas', 'descuento_cupon');
    await queryInterface.removeColumn('ventas', 'codigo_descuento');
    await queryInterface.removeColumn('pedidos', 'descuento_cupon');
    await queryInterface.removeColumn('pedidos', 'codigo_descuento');
    await queryInterface.dropTable('descuentos');
  }
};
