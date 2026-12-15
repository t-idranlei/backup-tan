// backend/src/models/batch_endorsement.js
module.exports = (sequelize, DataTypes) => {
  const BatchEndorsement = sequelize.define('BatchEndorsement', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    mrf_id: { type: DataTypes.UUID, allowNull: false },
    endorsed_by: { type: DataTypes.UUID, allowNull: false }, // user id
    endorsed_at: { type: DataTypes.DATE, allowNull: false },
    batch_start: { type: DataTypes.DATEONLY, allowNull: true }, // set by training supervisor
    batch_end: { type: DataTypes.DATEONLY, allowNull: true },
    trainer: { type: DataTypes.STRING(150), allowNull: true }, // set later
    notes: { type: DataTypes.TEXT, allowNull: true },
  }, { tableName: 'batch_endorsements', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', underscored: true });
  BatchEndorsement.associate = (models) => {
    BatchEndorsement.belongsTo(models.Mrf, { foreignKey: 'mrf_id', as: 'mrf' });
    BatchEndorsement.hasMany(models.BatchEndorsementApplicant, { foreignKey: 'batch_id', as: 'entries' });
  };
  return BatchEndorsement;
};