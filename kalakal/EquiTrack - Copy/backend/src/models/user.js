// backend/src/models/user.js
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    full_name: { type: DataTypes.STRING(150), allowNull: false },
    role: { type: DataTypes.ENUM('super_admin', 'admin', 'recruiter'), allowNull: false },
    site_id: { type: DataTypes.UUID, allowNull: true }, // null = all sites (super_admin)
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  }, { tableName: 'users', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at', underscored: true });
  User.associate = (models) => {
    User.belongsTo(models.Site, { foreignKey: 'site_id', as: 'site' });
  };
  return User;
};