'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('positions', 'role_summary', {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn('positions', 'key_responsibilities', {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn('positions', 'min_education', {
      type: Sequelize.STRING(150),
      allowNull: true,
    });

    await queryInterface.addColumn('positions', 'experience', {
      type: Sequelize.STRING(150),
      allowNull: true,
    });

    await queryInterface.addColumn('positions', 'skills', {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn('positions', 'jd_status', {
      type: Sequelize.ENUM('Draft', 'For Approval', 'Approved', 'Rejected'),
      allowNull: false,
      defaultValue: 'Approved',
      after: 'is_active',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('positions', 'jd_status');
    await queryInterface.removeColumn('positions', 'skills');
    await queryInterface.removeColumn('positions', 'experience');
    await queryInterface.removeColumn('positions', 'min_education');
    await queryInterface.removeColumn('positions', 'key_responsibilities');
    await queryInterface.removeColumn('positions', 'role_summary');
  },
};