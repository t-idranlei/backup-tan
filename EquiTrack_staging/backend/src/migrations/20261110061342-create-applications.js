'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('applications', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      applicant_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'applicants', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      mrf_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'mrfs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      site_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'sites', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      stage: { type: Sequelize.ENUM('pooled', 'initial_interview', 'final_interview', 'job_offer', 'ready_to_endorse', 'endorsed', 'hired'), defaultValue: 'pooled' },
      stage_entered_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      counts_toward_mrf: { type: Sequelize.BOOLEAN, defaultValue: false },
      outcome: { type: Sequelize.ENUM('active', 'withdrawn', 'not_passed', 'declined', 'moved', 'reserve'), defaultValue: 'active' },
      released_at: { type: Sequelize.DATE, allowNull: true },
      release_reason: { type: Sequelize.STRING(255), allowNull: true },
      can_re_pool: { type: Sequelize.BOOLEAN, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    // app-level check nalang muna (partial unique index noted in docs/PROJECT.md)
    await queryInterface.addIndex('applications', ['applicant_id'], {
      name: 'idx_applications_applicant',
    });
    await queryInterface.addIndex('applications', ['mrf_id'], {
      name: 'idx_applications_mrf',
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('applications');
  },
};