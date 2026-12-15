const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const NotificationLog = sequelize.define('NotificationLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    employee_id: {
        type: DataTypes.INTEGER,
        allowNull: true   // ← FIXED: can be null
    },
    type: {
        type: DataTypes.ENUM('new_submission', 'resubmission', 'printed', 'expiring_soon', 'system'),
        allowNull: false
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    is_sent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    sent_at: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: 'notification_logs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
});

module.exports = NotificationLog;