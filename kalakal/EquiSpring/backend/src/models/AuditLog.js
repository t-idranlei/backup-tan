const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AuditLog = sequelize.define('AuditLog', {
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    admin_id:{
        type: DataTypes.INTEGER,
        allowNull: false
    },
    action:{
        type: DataTypes.STRING(100),
        allowNull: false 
    },
    details:{
        type: DataTypes.JSON,
        allowNull: true
    },
    ip_address:{
        type: DataTypes.STRING(45),
        allowNull: true
    }
},{
    tableName: 'audit_logs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
    
});

module.exports = AuditLog;