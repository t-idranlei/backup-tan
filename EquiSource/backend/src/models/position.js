const { DEPARTMENTS } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  const Position = sequelize.define(
    'Position',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      job_id: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      job_title: { type: DataTypes.STRING(150), allowNull: false },
      job_description: { type: DataTypes.STRING(255), allowNull: true },
      department_id: { type: DataTypes.INTEGER, allowNull: false },
      business_unit: {
        type: DataTypes.ENUM('Operations', 'Operations Support'),
        allowNull: true,
      },
      services: { type: DataTypes.STRING(100), allowNull: true },
      rank: { type: DataTypes.ENUM('L1', 'L2', 'L3', 'L4'), allowNull: true },
      pay_band: { type: DataTypes.ENUM('B1', 'B2', 'B3', 'B4'), allowNull: true },
      reports_to_id: { type: DataTypes.INTEGER, allowNull: true },
      supervises: { type: DataTypes.STRING(255), allowNull: true },
      coordinates_with: { type: DataTypes.STRING(255), allowNull: true },
      endorser: { type: DataTypes.STRING(150), allowNull: true },
      immediate_supervisor: { type: DataTypes.STRING(150), allowNull: true },
      hiring_track: {
        type: DataTypes.ENUM('With training', 'No training'),
        allowNull: true,
      },
      equipment_kit: { type: DataTypes.STRING(100), allowNull: true },
      campaign: { type: DataTypes.STRING(100), allowNull: true },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: { min: 1 },
      },
      requested_by: { type: DataTypes.INTEGER, allowNull: false },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      jd_status: {
        type: DataTypes.ENUM('Draft', 'For Approval', 'Approved', 'Rejected'),
        allowNull: false,
        defaultValue: 'Approved',
      },
      role_summary: { type: DataTypes.TEXT, allowNull: true },
      key_responsibilities: { type: DataTypes.TEXT, allowNull: true },
      min_education: { type: DataTypes.STRING(150), allowNull: true },
      experience: { type: DataTypes.STRING(150), allowNull: true },
      skills: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      tableName: 'positions',
      underscored: true,
      timestamps: true,
    }
  );

  return Position;
};
