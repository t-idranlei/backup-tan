'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('jd_approvals', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      position_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'positions', key: 'id' },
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

    await queryInterface.addIndex('jd_approvals', ['position_id'], {
      name: 'jd_approvals_position_idx',
    });
    await queryInterface.addIndex('jd_approvals', ['approver_id'], {
      name: 'jd_approvals_approver_idx',
    });
    await queryInterface.addIndex('jd_approvals', ['position_id', 'step'], {
      name: 'jd_approvals_position_step_idx',
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('jd_approvals');
  },
};