'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('applicants', 'source', {
      type: Sequelize.ENUM('walk_in', 'jobstreet', 'indeed', 'linkedin', 'facebook_jobs', 'employee_referral', 're_pooled'),
      allowNull: true,
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('applicants', 'source', {
      type: Sequelize.ENUM('walk_in', 'jobstreet', 'facebook_jobs', 'employee_referral', 're_pooled'),
      allowNull: true,
    });
  },
};