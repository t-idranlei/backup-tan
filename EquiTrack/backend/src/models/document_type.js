// backend/src/models/document_type.js
module.exports = (sequelize, DataTypes) => {
  const DocumentType = sequelize.define('DocumentType', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    code: { type: DataTypes.STRING(30), allowNull: false, unique: true }, // tor, diploma, psa, nbi...
    name: { type: DataTypes.STRING(100), allowNull: false },
    requires_valid_until: { type: DataTypes.BOOLEAN, defaultValue: false }, // NBI, Police Clearance
    sort_order: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, { tableName: 'document_types', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', underscored: true });
  DocumentType.associate = (models) => {
    DocumentType.hasMany(models.Document201, { foreignKey: 'document_type_id', as: 'documents' });
  };
  return DocumentType;
};