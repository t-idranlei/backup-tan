'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('positions', 'business_unit', {
      type: Sequelize.ENUM('Operations', 'Operations Support'),
      allowNull: true,
      after: 'department',
    });

    await queryInterface.addColumn('positions', 'services', {
      type: Sequelize.STRING(100),
      allowNull: true,
      after: 'business_unit',
    });

    await queryInterface.addColumn('positions', 'rank', {
      type: Sequelize.ENUM('L1', 'L2', 'L3', 'L4'),
      allowNull: true,
      after: 'services',
    });

    await queryInterface.addColumn('positions', 'pay_band', {
      type: Sequelize.ENUM('B1', 'B2', 'B3', 'B4'),
      allowNull: true,
      after: 'rank',
    });

    await queryInterface.addColumn('positions', 'reports_to_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'positions',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
      after: 'pay_band',
    });

    await queryInterface.addColumn('positions', 'hiring_track', {
      type: Sequelize.ENUM('With training', 'No training'),
      allowNull: true,
      after: 'reports_to_id',
    });

    await queryInterface.addColumn('positions', 'equipment_kit', {
      type: Sequelize.STRING(100),
      allowNull: true,
      after: 'hiring_track',
    });

    await queryInterface.addIndex('positions', ['business_unit'], {
      name: 'positions_business_unit_idx',
    });

    await queryInterface.addIndex('positions', ['rank'], {
      name: 'positions_rank_idx',
    });

    await queryInterface.addIndex('positions', ['reports_to_id'], {
      name: 'positions_reports_to_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('positions', 'positions_reports_to_idx');
    await queryInterface.removeIndex('positions', 'positions_rank_idx');
    await queryInterface.removeIndex('positions', 'positions_business_unit_idx');

    await queryInterface.removeColumn('positions', 'equipment_kit');
    await queryInterface.removeColumn('positions', 'hiring_track');
    await queryInterface.removeColumn('positions', 'reports_to_id');
    await queryInterface.removeColumn('positions', 'pay_band');
    await queryInterface.removeColumn('positions', 'rank');
    await queryInterface.removeColumn('positions', 'services');
    await queryInterface.removeColumn('positions', 'business_unit');
  },
};