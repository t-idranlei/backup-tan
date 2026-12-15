'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mrf_attachments', {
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
      kind: {
        type: Sequelize.ENUM('Job Order Request', 'Other'),
        allowNull: false,
        defaultValue: 'Job Order Request',
      },
      filename: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      filepath: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      filesize: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      mimetype: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      uploaded_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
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

    await queryInterface.addIndex('mrf_attachments', ['mrf_id'], {
      name: 'mrf_attachments_mrf_idx',
    });

    await queryInterface.addIndex('mrf_attachments', ['kind'], {
      name: 'mrf_attachments_kind_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('mrf_attachments');
  },
};