'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('positions', 'is_active', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      after: 'requested_by',
    });

    await queryInterface.addIndex('positions', ['is_active'], {
      name: 'positions_is_active_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('positions', 'positions_is_active_idx');
    await queryInterface.removeColumn('positions', 'is_active');
  },
};