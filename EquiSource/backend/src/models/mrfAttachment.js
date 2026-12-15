module.exports = (sequelize, DataTypes) => {
  const MrfAttachment = sequelize.define(
    'MrfAttachment',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      mrf_id: { type: DataTypes.INTEGER, allowNull: false },
      kind: {
        type: DataTypes.ENUM('Job Order Request', 'Other'),
        allowNull: false,
        defaultValue: 'Job Order Request',
      },
      filename: { type: DataTypes.STRING(255), allowNull: false },
      filepath: { type: DataTypes.STRING(255), allowNull: false },
      filesize: { type: DataTypes.INTEGER, allowNull: true },
      mimetype: { type: DataTypes.STRING(100), allowNull: true },
      uploaded_by: { type: DataTypes.INTEGER, allowNull: true },
    },
    {
      tableName: 'mrf_attachments',
      underscored: true,
      timestamps: true,
    }
  );

  return MrfAttachment;
};