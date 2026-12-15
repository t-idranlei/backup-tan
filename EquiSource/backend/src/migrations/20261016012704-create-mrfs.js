'use strict';

const { DEPARTMENTS } = require('../utils/constants');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mrfs', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      mrf_number: {
        type: Sequelize.STRING(30),
        allowNull: false,
        unique: true,
      },
      request_type: {
        type: Sequelize.ENUM('New Position', 'Replacement'),
        allowNull: false,
      },
      position_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'positions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      requestor_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      department: {
        type: Sequelize.ENUM(...DEPARTMENTS),
        allowNull: false,
      },
      business_unit: {
        type: Sequelize.ENUM('Operations', 'Operations Support'),
        allowNull: true,
      },
      campaign: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      rank: {
        type: Sequelize.ENUM('L1', 'L2', 'L3', 'L4'),
        allowNull: true,
      },
      pay_band: {
        type: Sequelize.ENUM('B1', 'B2', 'B3', 'B4'),
        allowNull: true,
      },
      hiring_track: {
        type: Sequelize.ENUM('With training', 'No training'),
        allowNull: true,
      },
      equipment_kit: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      date_needed: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      shift: {
        type: Sequelize.ENUM('Day', 'Night', 'Mid shift'),
        allowNull: true,
      },
      reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      replaced_employee_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      replaced_last_day: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM(
          'Draft',
          'Submitted',
          'In Review',
          'Approved',
          'Returned',
          'Rejected',
          'Closed'
        ),
        allowNull: false,
        defaultValue: 'Draft',
      },
      current_step: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      total_steps: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_backfill: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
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

    await queryInterface.addIndex('mrfs', ['mrf_number'], {
      name: 'mrfs_number_idx',
      unique: true,
    });
    await queryInterface.addIndex('mrfs', ['position_id'], {
      name: 'mrfs_position_idx',
    });
    await queryInterface.addIndex('mrfs', ['requestor_id'], {
      name: 'mrfs_requestor_idx',
    });
    await queryInterface.addIndex('mrfs', ['status'], {
      name: 'mrfs_status_idx',
    });
    await queryInterface.addIndex('mrfs', ['request_type'], {
      name: 'mrfs_request_type_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mrfs');
  },
};