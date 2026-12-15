const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PrintLog = sequelize.define('PrintLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    printed_by: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    printed_date: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    is_reprint: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    reprint_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    status: {
        type: DataTypes.ENUM('success', 'failed'),
        defaultValue: 'success'
    }
}, {
    tableName: 'print_logs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = PrintLog;