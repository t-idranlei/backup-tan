// backend/src/models/batch_endorsement_applicant.js
module.exports = (sequelize, DataTypes) => {
  const BatchEndorsementApplicant = sequelize.define('BatchEndorsementApplicant', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    batch_id: { type: DataTypes.UUID, allowNull: false },
    application_id: { type: DataTypes.UUID, allowNull: false },
    outcome: { type: DataTypes.ENUM('pending', 'passed', 'failed', 'dropped', 'awol'), defaultValue: 'pending' },
    outcome_at: { type: DataTypes.DATE, allowNull: true },
  }, {
    tableName: 'batch_endorsement_applicants',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
    indexes: [
      { unique: true, fields: ['batch_id', 'application_id'], name: 'uniq_app_per_batch' },
    ],
  });
  BatchEndorsementApplicant.associate = (models) => {
    BatchEndorsementApplicant.belongsTo(models.BatchEndorsement, { foreignKey: 'batch_id', as: 'batch' });
    BatchEndorsementApplicant.belongsTo(models.Application, { foreignKey: 'application_id', as: 'application' });
  };
  return BatchEndorsementApplicant;
};