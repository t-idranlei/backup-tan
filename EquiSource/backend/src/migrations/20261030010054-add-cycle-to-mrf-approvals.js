'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add cycle column, default 1 for all existing rows
    await queryInterface.addColumn('mrf_approvals', 'cycle', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
    });

    // 2. Drop old unique (mrf_id, step)
    await queryInterface.removeIndex(
      'mrf_approvals',
      'mrf_approvals_mrf_step_idx'
    );

    // 3. New unique (mrf_id, cycle, step)
    await queryInterface.addIndex(
      'mrf_approvals',
      ['mrf_id', 'cycle', 'step'],
      {
        unique: true,
        name: 'mrf_approvals_mrf_cycle_step_idx',
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex(
      'mrf_approvals',
      'mrf_approvals_mrf_cycle_step_idx'
    );

    await queryInterface.addIndex('mrf_approvals', ['mrf_id', 'step'], {
      unique: true,
      name: 'mrf_approvals_mrf_step_idx',
    });

    await queryInterface.removeColumn('mrf_approvals', 'cycle');
  },
};