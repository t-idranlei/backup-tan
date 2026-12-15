'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('positions', 'supervises', {
      type: Sequelize.STRING(255),
      allowNull: true,
      after: 'reports_to_id',
    });

    await queryInterface.addColumn('positions', 'coordinates_with', {
      type: Sequelize.STRING(255),
      allowNull: true,
      after: 'supervises',
    });

    // "Endorsed by" choice on the JD form: "Immediate Supervisor", "<Name> (Dept. Head)", ...
    await queryInterface.addColumn('positions', 'endorser', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'coordinates_with',
    });

    // Supervisor's name, only used when endorser = "Immediate Supervisor"
    await queryInterface.addColumn('positions', 'immediate_supervisor', {
      type: Sequelize.STRING(150),
      allowNull: true,
      after: 'endorser',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('positions', 'immediate_supervisor');
    await queryInterface.removeColumn('positions', 'endorser');
    await queryInterface.removeColumn('positions', 'coordinates_with');
    await queryInterface.removeColumn('positions', 'supervises');
  },
};
