// backend/src/models/applicant.js
module.exports = (sequelize, DataTypes) => {
  const Applicant = sequelize.define(
    "Applicant",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      applicant_number: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
      }, // APP-2026-0001
      first_name: { type: DataTypes.STRING(80), allowNull: false },
      middle_name: { type: DataTypes.STRING(80), allowNull: true },
      last_name: { type: DataTypes.STRING(80), allowNull: false },
      mobile: { type: DataTypes.STRING(20), allowNull: false, unique: true }, // dedupe key, 09XXXXXXXXX
      email: { type: DataTypes.STRING(150), allowNull: true },
      city: { type: DataTypes.STRING(100), allowNull: true },
      source: {
        type: DataTypes.ENUM(
          "walk_in",
          "jobstreet",
          "indeed",
          "linkedin",
          "facebook_jobs",
          "employee_referral",
          "re_pooled",
        ),
        allowNull: true,
      },
      on_file_since: { type: DataTypes.DATEONLY, allowNull: false },
      cv_file_path: { type: DataTypes.STRING(255), allowNull: true }, // relative to backend/, e.g. uploads/Juan_Cruz_1a2b3c4d/cv-1763520000000.pdf
      cv_original_name: { type: DataTypes.STRING(255), allowNull: true },
    },
    {
      tableName: "applicants",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
      underscored: true,
    },
  );
  Applicant.associate = (models) => {
    Applicant.hasMany(models.Application, {
      foreignKey: "applicant_id",
      as: "applications",
    });
  };
  return Applicant;
};
