module.exports = (sequelize, DataTypes) => {
  const MrfSite = sequelize.define(
    'MrfSite',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      mrf_id: { type: DataTypes.INTEGER, allowNull: false },
      site: { type: DataTypes.STRING(50), allowNull: false },
      headcount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: { min: 1 },
      },
      filled: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'mrf_sites',
      underscored: true,
      timestamps: true,
    }
  );

  return MrfSite;
};