'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('applicants', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      applicant_number: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      first_name: { type: Sequelize.STRING(80), allowNull: false },
      middle_name: { type: Sequelize.STRING(80), allowNull: true },
      last_name: { type: Sequelize.STRING(80), allowNull: false },
      mobile: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      email: { type: Sequelize.STRING(150), allowNull: true },
      city: { type: Sequelize.STRING(100), allowNull: true },
      source: { type: Sequelize.ENUM('walk_in', 'jobstreet', 'facebook_jobs', 'employee_referral', 're_pooled'), allowNull: true },
      on_file_since: { type: Sequelize.DATEONLY, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('applicants');
  },
};