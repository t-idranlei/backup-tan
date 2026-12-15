'use strict';

// The CV belongs to the person, not to one MRF application, so it lives on
// applicants and carries over when they are re-pooled.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('applicants', 'cv_file_path', {
      type: Sequelize.STRING(255),
      allowNull: true,
      after: 'on_file_since',
    });
    await queryInterface.addColumn('applicants', 'cv_original_name', {
      type: Sequelize.STRING(255),
      allowNull: true,
      after: 'cv_file_path',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('applicants', 'cv_original_name');
    await queryInterface.removeColumn('applicants', 'cv_file_path');
  },
};
