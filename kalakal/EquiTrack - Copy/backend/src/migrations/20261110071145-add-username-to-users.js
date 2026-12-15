'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'username', {
      type: Sequelize.STRING(50),
      allowNull: true,
      unique: true,
      after: 'email',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('users', 'username');
  },
};