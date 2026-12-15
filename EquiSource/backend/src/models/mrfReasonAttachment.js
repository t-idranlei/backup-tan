'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MrfReasonAttachment extends Model {
    static associate(models) {
      MrfReasonAttachment.belongsTo(models.Mrf, {
        foreignKey: 'mrf_id',
        as: 'mrf',
      });
    }
  }
  MrfReasonAttachment.init(
    {
      mrf_id: DataTypes.INTEGER,
      file_path: DataTypes.STRING,
      original_name: DataTypes.STRING,
      file_size: DataTypes.INTEGER,
      mime_type: DataTypes.STRING,
    },
    {
      sequelize,
      modelName: 'MrfReasonAttachment',
      tableName: 'mrf_reason_attachments',
      underscored: true,
    }
  );
  return MrfReasonAttachment;
};