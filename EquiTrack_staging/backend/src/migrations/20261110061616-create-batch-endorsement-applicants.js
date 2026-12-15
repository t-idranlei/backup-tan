'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('batch_endorsement_applicants', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      batch_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'batch_endorsements', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      application_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      outcome: { type: Sequelize.ENUM('pending', 'passed', 'failed', 'dropped', 'awol'), defaultValue: 'pending' },
      outcome_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('batch_endorsement_applicants', ['batch_id', 'application_id'], {
      unique: true,
      name: 'uniq_app_per_batch',
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('batch_endorsement_applicants');
  },
};