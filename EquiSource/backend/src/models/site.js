'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Site extends Model {
    static associate(models) {
      // Standalone lookup table. No associations needed for now.
    }
  }
  Site.init(
    {
      code: DataTypes.STRING,
      name: DataTypes.STRING,
      address: DataTypes.STRING,
      is_active: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: 'Site',
      tableName: 'sites',
      underscored: true,
    }
  );
  return Site;
};