'use strict';

const { DEPARTMENTS } = require('../utils/constants');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('positions', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      job_id: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      job_title: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      job_description: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      department: {
        type: Sequelize.ENUM(...DEPARTMENTS),
        allowNull: false,
      },
      campaign: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      requested_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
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

    await queryInterface.addIndex('positions', ['department'], {
      name: 'positions_department_idx',
    });
    await queryInterface.addIndex('positions', ['requested_by'], {
      name: 'positions_requested_by_idx',
    });
    await queryInterface.addIndex('positions', ['campaign'], {
      name: 'positions_campaign_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('positions');
  },
};