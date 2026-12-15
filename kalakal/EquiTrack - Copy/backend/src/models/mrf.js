// backend/src/models/mrf.js
module.exports = (sequelize, DataTypes) => {
  const Mrf = sequelize.define('Mrf', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    // EquiSource reference
    equisource_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    mrf_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },

    // Position
    position_id: { type: DataTypes.INTEGER, allowNull: false },
    position_name: { type: DataTypes.STRING(150), allowNull: false },

    // Request
    request_type: { type: DataTypes.ENUM('Additional', 'New Position', 'Replacement'), allowNull: false },
    requestor_id: { type: DataTypes.INTEGER, allowNull: false },
    department_id: { type: DataTypes.INTEGER, allowNull: true },
    business_unit: { type: DataTypes.ENUM('Operations', 'Operations Support'), allowNull: true },
    campaign: { type: DataTypes.STRING(100), allowNull: true },
    rank: { type: DataTypes.ENUM('L1', 'L2', 'L3', 'L4'), allowNull: true },
    pay_band: { type: DataTypes.ENUM('B1', 'B2', 'B3', 'B4'), allowNull: true },
    hiring_track: { type: DataTypes.ENUM('With training', 'No training'), allowNull: true },
    equipment_kit: { type: DataTypes.STRING(100), allowNull: true },
    date_needed: { type: DataTypes.DATEONLY, allowNull: true },
    shift: { type: DataTypes.ENUM('Day', 'Night', 'Mid shift'), allowNull: true },
    reason: { type: DataTypes.TEXT, allowNull: true },
    replaced_employee_id: { type: DataTypes.INTEGER, allowNull: true },
    replaced_last_day: { type: DataTypes.DATEONLY, allowNull: true },

    // Status
    status: { type: DataTypes.ENUM('Draft', 'Submitted', 'In Review', 'Approved', 'Returned', 'Rejected', 'Closed'), allowNull: false, defaultValue: 'Draft' },
    current_step: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    total_steps: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_backfill: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

    // EquiTrack-specific
    requested_headcount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    passed_final_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    site_id: { type: DataTypes.UUID, allowNull: false },
  }, {
    tableName: 'mrfs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true,
  });

  Mrf.associate = (models) => {
    Mrf.belongsTo(models.Site, { foreignKey: 'site_id', as: 'site' });
    Mrf.hasMany(models.Application, { foreignKey: 'mrf_id', as: 'applications' });
    Mrf.hasMany(models.BatchEndorsement, { foreignKey: 'mrf_id', as: 'batches' });
  };

  return Mrf;
};