const { DataTypes } = require('sequelize');
const { sequelize } = require("../config/database");

const Employee = sequelize.define('Employee', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    eid: {
        type: DataTypes.STRING(10),
        unique: true,
        allowNull: false,
        comment: 'Format: 3585, 3586, 3587...'
    },
    company_eid: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    previous_eid: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    regularized_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    department_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    position_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    date_of_hire: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    validity_start: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    validity_end: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    photo_url: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    signature_url: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    qr_code: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    emergency_contact: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    duplicate_key: {
        type: DataTypes.STRING(255),
        unique: true,
        allowNull: false
    },
    original_eid: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    resubmit_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    status: {
        type: DataTypes.ENUM('pending', 'printed', 'expired', 'archived'),
        defaultValue: 'pending'
    },
    printed_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    last_print_date: {
        type: DataTypes.DATE,
        allowNull: true
    },
    reprint_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    remarks: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    deleted_at: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: 'employees',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    paranoid: true,
    deletedAt: 'deleted_at'
});

module.exports = Employee;