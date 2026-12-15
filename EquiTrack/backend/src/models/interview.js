// backend/src/models/interview.js
module.exports = (sequelize, DataTypes) => {
  const Interview = sequelize.define('Interview', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    application_id: { type: DataTypes.UUID, allowNull: false },
    type: { type: DataTypes.ENUM('initial', 'final'), allowNull: false },
    scheduled_at: { type: DataTypes.DATE, allowNull: true },
    interviewer: { type: DataTypes.STRING(150), allowNull: true },
    result: { type: DataTypes.ENUM('pending', 'passed', 'not_passed'), defaultValue: 'pending' },
    notes: { type: DataTypes.TEXT, allowNull: true },
    decided_by: { type: DataTypes.UUID, allowNull: true }, // user id
    decided_at: { type: DataTypes.DATE, allowNull: true },
  }, { tableName: 'interviews', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', underscored: true });
  Interview.associate = (models) => {
    Interview.belongsTo(models.Application, { foreignKey: 'application_id', as: 'application' });
  };
  return Interview;
};