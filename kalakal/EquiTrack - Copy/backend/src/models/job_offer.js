// backend/src/models/job_offer.js
module.exports = (sequelize, DataTypes) => {
  const JobOffer = sequelize.define('JobOffer', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    application_id: { type: DataTypes.UUID, allowNull: false, unique: true }, // one active offer per app
    basic_pay: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    rice_allowance: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    transport_allowance: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    contract_type: { type: DataTypes.ENUM('probationary', 'regular', 'project'), allowNull: true },
    contract_duration_months: { type: DataTypes.INTEGER, allowNull: true },
    sent_at: { type: DataTypes.DATE, allowNull: true },
    accepted_at: { type: DataTypes.DATE, allowNull: true },
    declined_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'job_offers', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', underscored: true });
  JobOffer.associate = (models) => {
    JobOffer.belongsTo(models.Application, { foreignKey: 'application_id', as: 'application' });
  };
  return JobOffer;
};