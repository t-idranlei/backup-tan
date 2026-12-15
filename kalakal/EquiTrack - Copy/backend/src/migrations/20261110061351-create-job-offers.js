'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('job_offers', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      application_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      basic_pay: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      rice_allowance: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      transport_allowance: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      contract_type: { type: Sequelize.ENUM('probationary', 'regular', 'project'), allowNull: true },
      contract_duration_months: { type: Sequelize.INTEGER, allowNull: true },
      sent_at: { type: Sequelize.DATE, allowNull: true },
      accepted_at: { type: Sequelize.DATE, allowNull: true },
      declined_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('job_offers');
  },
};