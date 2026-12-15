module.exports = (sequelize, DataTypes) => {
  const MrfApproval = sequelize.define(
    'MrfApproval',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      mrf_id: { type: DataTypes.INTEGER, allowNull: false },
      step: { type: DataTypes.INTEGER, allowNull: false },
      role: { type: DataTypes.STRING(50), allowNull: false },
      approver_id: { type: DataTypes.INTEGER, allowNull: true },
      decision: {
        type: DataTypes.ENUM('Pending', 'Approved', 'Returned', 'Rejected'),
        allowNull: false,
        defaultValue: 'Pending',
      },
      remarks: { type: DataTypes.TEXT, allowNull: true },
      decided_at: { type: DataTypes.DATE, allowNull: true },
      cycle: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
    },
    {
      tableName: 'mrf_approvals',
      underscored: true,
      timestamps: true,
    }
  );

  return MrfApproval;
};
