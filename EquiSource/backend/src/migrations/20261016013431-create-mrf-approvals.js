'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mrf_approvals', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      mrf_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'mrfs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      step: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      role: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      approver_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      decision: {
        type: Sequelize.ENUM('Pending', 'Approved', 'Returned', 'Rejected'),
        allowNull: false,
        defaultValue: 'Pending',
      },
      remarks: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      decided_at: {
        type: Sequelize.DATE,
        allowNull: true,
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

    await queryInterface.addIndex('mrf_approvals', ['mrf_id'], {
      name: 'mrf_approvals_mrf_idx',
    });

    await queryInterface.addIndex('mrf_approvals', ['approver_id'], {
      name: 'mrf_approvals_approver_idx',
    });

    await queryInterface.addIndex('mrf_approvals', ['decision'], {
      name: 'mrf_approvals_decision_idx',
    });

    await queryInterface.addIndex('mrf_approvals', ['mrf_id', 'step'], {
      name: 'mrf_approvals_mrf_step_idx',
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mrf_approvals');
  },
};