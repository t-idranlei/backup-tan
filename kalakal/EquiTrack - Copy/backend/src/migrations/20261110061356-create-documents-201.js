'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('documents_201', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true, allowNull: false },
      application_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'applications', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      document_type_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'document_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      id_number: { type: Sequelize.STRING(80), allowNull: true },
      valid_until: { type: Sequelize.DATEONLY, allowNull: true },
      file_path: { type: Sequelize.STRING(255), allowNull: true },
      original_seen: { type: Sequelize.BOOLEAN, defaultValue: false },
      status: { type: Sequelize.ENUM('missing', 'received', 'verified', 'rejected'), defaultValue: 'missing' },
      verified_by: { type: Sequelize.UUID, allowNull: true },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      last_followup_at: { type: Sequelize.DATE, allowNull: true },
      rejection_reason: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('documents_201', ['application_id', 'document_type_id'], {
      unique: true,
      name: 'uniq_doc_per_application_type',
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('documents_201');
  },
};