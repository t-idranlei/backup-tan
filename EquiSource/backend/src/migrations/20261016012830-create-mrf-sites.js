'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mrf_sites', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      mrf_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'mrfs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      site: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      headcount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      filled: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('mrf_sites', ['mrf_id'], {
      name: 'mrf_sites_mrf_idx',
    });

    await queryInterface.addIndex('mrf_sites', ['mrf_id', 'site'], {
      name: 'mrf_sites_unique_site_idx',
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mrf_sites');
  },
};