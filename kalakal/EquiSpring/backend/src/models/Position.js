const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Position = sequelize.define('Position', {
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name:{
        type: DataTypes.STRING(100),
        allowNull: false
    },
    department_id:{
        type: DataTypes.INTEGER,
        allowNull: true
    },
    description:{
        type: DataTypes.TEXT,
        allowNull: true
    }
},{
    tableName: 'positions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

module.exports = Position;