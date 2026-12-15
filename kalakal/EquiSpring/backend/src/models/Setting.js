const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Setting = sequelize.define('Setting', {
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    key_name:{
        type: DataTypes.STRING(50),
        unique: true,
        allowNull: false
    },
    value:{
        type: DataTypes.TEXT,
        allowNull: true
    },
    description:{
        type: DataTypes.TEXT, 
        allowNull: true
    }
},{
    tableName: 'settings',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

module.exports = Setting;