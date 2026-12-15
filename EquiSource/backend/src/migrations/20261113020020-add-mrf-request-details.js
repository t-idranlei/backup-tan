'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add the new columns para sa HR request details
    await queryInterface.addColumn('mrfs', 'internal_movement_type', {
      type: Sequelize.ENUM('Internal Movement', 'Direct Hire', 'Outsourced Manpower'),
      allowNull: true,
      after: 'request_type', // Optional: para maayos ang column order
    });

    await queryInterface.addColumn('mrfs', 'employment_type', {
      type: Sequelize.ENUM('Probationary', 'Project-based', 'Contractual', 'Reliever'),
      allowNull: true,
      after: 'internal_movement_type',
    });

    await queryInterface.addColumn('mrfs', 'hiring_type', {
      type: Sequelize.ENUM('Direct', 'Outsourced'),
      allowNull: true,
      after: 'employment_type',
    });

    await queryInterface.addColumn('mrfs', 'reason_attachment', {
      type: Sequelize.STRING,
      allowNull: true, // Optional, since text reason OR file attachment can be used
      after: 'reason',
    });

    // 2. Remove the shift column (as requested by HR)
    await queryInterface.removeColumn('mrfs', 'shift');
  },

  async down(queryInterface, Sequelize) {
    // Revert changes if we need to rollback
    await queryInterface.removeColumn('mrfs', 'internal_movement_type');
    await queryInterface.removeColumn('mrfs', 'employment_type');
    await queryInterface.removeColumn('mrfs', 'hiring_type');
    await queryInterface.removeColumn('mrfs', 'reason_attachment');

    // Add shift back (adjust ENUM values kung iba 'yung original)
    await queryInterface.addColumn('mrfs', 'shift', {
      type: Sequelize.ENUM('Day', 'Night', 'Mid', 'Rotational'),
      allowNull: true,
    });
  }
};