'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'must_change_password', {
      type: Sequelize.BOOLEAN,
      defaultValue: true,
      allowNull: false,
      after: 'is_active',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('users', 'must_change_password');
  },
};