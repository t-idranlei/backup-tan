'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mrfs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },

      // ── EquiSource reference ──
      equisource_id: { type: Sequelize.INTEGER, allowNull: false, unique: true },
      mrf_number: { type: Sequelize.STRING(30), allowNull: false, unique: true },

      // ── Position ──
      position_id: { type: Sequelize.INTEGER, allowNull: false },
      position_name: { type: Sequelize.STRING(150), allowNull: false },

      // ── Request ──
      request_type: { type: Sequelize.ENUM('Additional', 'New Position', 'Replacement'), allowNull: false },
      requestor_id: { type: Sequelize.INTEGER, allowNull: false },
      department_id: { type: Sequelize.INTEGER, allowNull: true },
      business_unit: { type: Sequelize.ENUM('Operations', 'Operations Support'), allowNull: true },
      campaign: { type: Sequelize.STRING(100), allowNull: true },
      rank: { type: Sequelize.ENUM('L1', 'L2', 'L3', 'L4'), allowNull: true },
      pay_band: { type: Sequelize.ENUM('B1', 'B2', 'B3', 'B4'), allowNull: true },
      hiring_track: { type: Sequelize.ENUM('With training', 'No training'), allowNull: true },
      equipment_kit: { type: Sequelize.STRING(100), allowNull: true },
      date_needed: { type: Sequelize.DATEONLY, allowNull: true },
      shift: { type: Sequelize.ENUM('Day', 'Night', 'Mid shift'), allowNull: true },
      reason: { type: Sequelize.TEXT, allowNull: true },
      replaced_employee_id: { type: Sequelize.INTEGER, allowNull: true },
      replaced_last_day: { type: Sequelize.DATEONLY, allowNull: true },

      // ── Status ──
      status: { type: Sequelize.ENUM('Draft', 'Submitted', 'In Review', 'Approved', 'Returned', 'Rejected', 'Closed'), allowNull: false, defaultValue: 'Draft' },
      current_step: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      total_steps: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_backfill: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },

      // ── EquiTrack-specific ──
      requested_headcount: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      passed_final_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      site_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'sites', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },

      // ── Timestamps ──
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('mrfs', ['status'], { name: 'idx_mrfs_status' });
    await queryInterface.addIndex('mrfs', ['site_id'], { name: 'idx_mrfs_site' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mrfs');
  },
};