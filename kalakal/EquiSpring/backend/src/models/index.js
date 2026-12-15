const { sequelize } = require('../config/database');
const Employee = require('./Employee');
const Department = require('./Department');
const Position = require('./Position');
const Admin = require('./Admin');
const PrintLog = require('./PrintLog');
const NotificationLog = require('./NotificationLog');
const AuditLog = require('./AuditLog');
const Setting = require('./Setting');
const SiteViewMapping = require('./SiteViewMapping');

// Define relationships
Department.hasMany(Employee, { foreignKey: 'department_id' });
Employee.belongsTo(Department, { foreignKey: 'department_id' });

Position.hasMany(Employee, { foreignKey: 'position_id' });
Employee.belongsTo(Position, { foreignKey: 'position_id' });

Admin.hasMany(PrintLog, { foreignKey: 'printed_by' });
PrintLog.belongsTo(Admin, { foreignKey: 'printed_by' });

Employee.hasMany(PrintLog, { foreignKey: 'employee_id' });
PrintLog.belongsTo(Employee, { foreignKey: 'employee_id' });

Employee.hasMany(NotificationLog, { foreignKey: 'employee_id' });
NotificationLog.belongsTo(Employee, { foreignKey: 'employee_id' });

Admin.hasMany(AuditLog, { foreignKey: 'admin_id' });
AuditLog.belongsTo(Admin, { foreignKey: 'admin_id' });

module.exports = {
    sequelize,
    Employee,
    Department,
    Position,
    Admin,
    PrintLog,
    NotificationLog,
    AuditLog,
    Setting,
    SiteViewMapping
};