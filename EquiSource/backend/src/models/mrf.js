const { DEPARTMENTS } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  const Mrf = sequelize.define(
    'Mrf',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      mrf_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
      request_type: {
        type: DataTypes.ENUM('Additional', 'New Position', 'Replacement'),
        allowNull: false,
      },
      position_id: { type: DataTypes.INTEGER, allowNull: false },
      requestor_id: { type: DataTypes.INTEGER, allowNull: false },
      department_id: { type: DataTypes.INTEGER, allowNull: true },
      business_unit: {
        type: DataTypes.ENUM('Operations', 'Operations Support'),
        allowNull: true,
      },
      campaign: { type: DataTypes.STRING(100), allowNull: true },
      rank: { type: DataTypes.ENUM('L1', 'L2', 'L3', 'L4'), allowNull: true },
      pay_band: { type: DataTypes.ENUM('B1', 'B2', 'B3', 'B4'), allowNull: true },
      hiring_track: {
        type: DataTypes.ENUM('With training', 'No training'),
        allowNull: true,
      },
      equipment_kit: { type: DataTypes.STRING(100), allowNull: true },
      date_needed: { type: DataTypes.DATEONLY, allowNull: true },
      // shift: {
      //   type: DataTypes.ENUM('Day', 'Night', 'Mid shift'),
      //   allowNull: true,
      // },
      reason: { type: DataTypes.TEXT, allowNull: true },
      replaced_employee_id: { type: DataTypes.INTEGER, allowNull: true },
      replaced_last_day: { type: DataTypes.DATEONLY, allowNull: true },
      status: {
        type: DataTypes.ENUM(
          'Draft',
          'Submitted',
          'In Review',
          'Approved',
          'Returned',
          'Rejected',
          'Closed'
        ),
        allowNull: false,
        defaultValue: 'Draft',
      },
      internal_movement_type: {
        type: DataTypes.ENUM('Internal Movement', 'Direct Hire', 'Outsourced Manpower'),
        allowNull: true,
      },
      employment_type: {
        type: DataTypes.ENUM('Probationary', 'Project-based', 'Contractual', 'Reliever'),
        allowNull: true,
      },
      hiring_type: {
        type: DataTypes.ENUM('Direct', 'Outsourced'),
        allowNull: true,
      },
      reason_attachment: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      current_step: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      total_steps: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_backfill: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      tableName: 'mrfs',
      underscored: true,
      timestamps: true,
    }
  );

  return Mrf;
};
