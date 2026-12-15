'use strict';

const { DEPARTMENTS, POSITIONS } = require('../utils/constants');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      eid: {
        type: Sequelize.STRING(6),
        allowNull: false,
        unique: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      username: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      password: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      department: {
        type: Sequelize.ENUM(...DEPARTMENTS),
        allowNull: false,
      },
      position: {
        type: Sequelize.ENUM(...POSITIONS),
        allowNull: false,
      },
      roles: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      must_change_password: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('users', ['department'], {
      name: 'users_department_idx',
    });
    await queryInterface.addIndex('users', ['is_active'], {
      name: 'users_is_active_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};