const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SiteViewMapping = sequelize.define('SiteViewMapping', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    admin_site: {
        type: DataTypes.ENUM('Zapote', 'Binondo', 'Cebu', 'Legazpi'),
        allowNull: false
    },
    visible_site: {
        type: DataTypes.ENUM('Zapote', 'Binondo', 'Cebu', 'Legazpi'),
        allowNull: false
    }
}, {
    tableName: 'site_view_mappings',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        {
            unique: true,
            fields: ['admin_site', 'visible_site']
        }
    ]
});

module.exports = SiteViewMapping;