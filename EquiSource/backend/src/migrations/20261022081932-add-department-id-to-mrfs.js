'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Remove old `department` column if it exists
    const tableInfo = await queryInterface.describeTable('mrfs');
    if (tableInfo.department) {
      await queryInterface.removeColumn('mrfs', 'department');
    }

    // Add department_id column
    await queryInterface.addColumn('mrfs', 'department_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'departments', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('mrfs', 'department_id');
    await queryInterface.addColumn('mrfs', 'department', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
  },
};