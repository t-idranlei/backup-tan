// backend/src/models/application.js
module.exports = (sequelize, DataTypes) => {
  const Application = sequelize.define('Application', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    applicant_id: { type: DataTypes.UUID, allowNull: false },
    mrf_id: { type: DataTypes.UUID, allowNull: false },
    site_id: { type: DataTypes.UUID, allowNull: false },
    stage: { type: DataTypes.ENUM('pooled', 'initial_interview', 'final_interview', 'job_offer', 'ready_to_endorse', 'endorsed', 'hired'), defaultValue: 'pooled' },
    stage_entered_at: { type: DataTypes.DATE, allowNull: false },
    counts_toward_mrf: { type: DataTypes.BOOLEAN, defaultValue: false },
    outcome: { type: DataTypes.ENUM('active', 'withdrawn', 'not_passed', 'declined', 'moved', 'reserve'), defaultValue: 'active' },
    released_at: { type: DataTypes.DATE, allowNull: true },
    release_reason: { type: DataTypes.STRING(255), allowNull: true },
    can_re_pool: { type: DataTypes.BOOLEAN, defaultValue: false },
  }, {
    tableName: 'applications',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
    indexes: [
      // one active pool per applicant at a time
      { unique: true, fields: ['applicant_id'], where: { outcome: 'active' }, name: 'uniq_active_pool_per_applicant' },
    ],
  });
  Application.associate = (models) => {
    Application.belongsTo(models.Applicant, { foreignKey: 'applicant_id', as: 'applicant' });
    Application.belongsTo(models.Mrf, { foreignKey: 'mrf_id', as: 'mrf' });
    Application.belongsTo(models.Site, { foreignKey: 'site_id', as: 'site' });
    Application.hasMany(models.Interview, { foreignKey: 'application_id', as: 'interviews' });
    Application.hasOne(models.JobOffer, { foreignKey: 'application_id', as: 'job_offer' });
    Application.hasMany(models.Document201, { foreignKey: 'application_id', as: 'documents' });
    Application.hasMany(models.BatchEndorsementApplicant, { foreignKey: 'application_id', as: 'batch_entries' });
  };
  return Application;
};