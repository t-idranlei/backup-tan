// backend/src/models/document_201.js
module.exports = (sequelize, DataTypes) => {
  const Document201 = sequelize.define('Document201', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    application_id: { type: DataTypes.UUID, allowNull: false },
    document_type_id: { type: DataTypes.UUID, allowNull: false },
    id_number: { type: DataTypes.STRING(80), allowNull: true },
    valid_until: { type: DataTypes.DATEONLY, allowNull: true }, // NBI, Police Clearance
    file_path: { type: DataTypes.STRING(255), allowNull: true },
    original_seen: { type: DataTypes.BOOLEAN, defaultValue: false },
    status: { type: DataTypes.ENUM('missing', 'received', 'verified', 'rejected'), defaultValue: 'missing' },
    verified_by: { type: DataTypes.UUID, allowNull: true },
    verified_at: { type: DataTypes.DATE, allowNull: true },
    last_followup_at: { type: DataTypes.DATE, allowNull: true },
    rejection_reason: { type: DataTypes.STRING(255), allowNull: true },
  }, {
    tableName: 'documents_201',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
    indexes: [
      { unique: true, fields: ['application_id', 'document_type_id'], name: 'uniq_doc_per_application_type' },
    ],
  });
  Document201.associate = (models) => {
    Document201.belongsTo(models.Application, { foreignKey: 'application_id', as: 'application' });
    Document201.belongsTo(models.DocumentType, { foreignKey: 'document_type_id', as: 'document_type' });
  };
  return Document201;
};