const { Sequelize, DataTypes } = require('sequelize');
const config = require('../config/database.js');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const db = { sequelize, Sequelize, DataTypes };

db.User = require('./user')(sequelize, DataTypes);
db.Position = require('./position')(sequelize, DataTypes);
db.Department = require('./department')(sequelize, DataTypes);
db.Campaign = require('./campaign')(sequelize, DataTypes);
db.Mrf = require('./mrf')(sequelize, DataTypes);
db.MrfSite = require('./mrfSite')(sequelize, DataTypes);
db.MrfApproval = require('./mrfApproval')(sequelize, DataTypes);
db.MrfAttachment = require('./mrfAttachment')(sequelize, DataTypes);
db.Site = require('./site')(sequelize, DataTypes);
// TAMA NA REQUIRE (walang .js, walang 's')
db.MrfReasonAttachment = require('./mrfReasonAttachment')(sequelize, DataTypes);

// User ↔ Department (User belongs to a department)
db.User.belongsTo(db.Department, { foreignKey: 'department_id', as: 'department' });
db.Department.hasMany(db.User, { foreignKey: 'department_id', as: 'users' });

db.Department.hasOne(db.User, {
  foreignKey: 'department_id',
  as: 'head',
  scope: {
    position: ['Manager', 'Senior Manager'],
    is_active: true,
  },
});

// Position ↔ Department
db.Position.belongsTo(db.Department, { foreignKey: 'department_id', as: 'department' });
db.Department.hasMany(db.Position, { foreignKey: 'department_id', as: 'positions' });

// MRF ↔ Department
db.Mrf.belongsTo(db.Department, { foreignKey: 'department_id', as: 'department' });
db.Department.hasMany(db.Mrf, { foreignKey: 'department_id', as: 'mrfs' });

// ── Position ↔ User ─────────────────────────────
db.Position.belongsTo(db.User, { foreignKey: 'requested_by', as: 'requester' });
db.User.hasMany(db.Position, { foreignKey: 'requested_by', as: 'positions' });

// ── Position self-reference ─────────────────────
db.Position.belongsTo(db.Position, { foreignKey: 'reports_to_id', as: 'reports_to' });
db.Position.hasMany(db.Position, { foreignKey: 'reports_to_id', as: 'direct_reports' });

// ── Mrf ↔ Position, User ────────────────────────
db.Mrf.belongsTo(db.Position, { foreignKey: 'position_id', as: 'position' });
db.Mrf.belongsTo(db.User, { foreignKey: 'requestor_id', as: 'requestor' });
db.Mrf.belongsTo(db.User, { foreignKey: 'replaced_employee_id', as: 'replaced_employee' });

// ── Mrf ↔ Sites, Approvals, Attachments ─────────
db.Mrf.hasMany(db.MrfSite, { foreignKey: 'mrf_id', as: 'sites' });
db.MrfSite.belongsTo(db.Mrf, { foreignKey: 'mrf_id', as: 'mrf' });

db.Mrf.hasMany(db.MrfApproval, { foreignKey: 'mrf_id', as: 'approvals' });
db.MrfApproval.belongsTo(db.Mrf, { foreignKey: 'mrf_id', as: 'mrf' });
db.MrfApproval.belongsTo(db.User, { foreignKey: 'approver_id', as: 'approver' });

db.Mrf.hasMany(db.MrfAttachment, { foreignKey: 'mrf_id', as: 'attachments' });
db.MrfAttachment.belongsTo(db.Mrf, { foreignKey: 'mrf_id', as: 'mrf' });
db.MrfAttachment.belongsTo(db.User, { foreignKey: 'uploaded_by', as: 'uploader' });

// ── Mrf ↔ Reason Attachments (BAGO) ─────────────
db.Mrf.hasMany(db.MrfReasonAttachment, { foreignKey: 'mrf_id', as: 'reason_attachments' });
db.MrfReasonAttachment.belongsTo(db.Mrf, { foreignKey: 'mrf_id', as: 'mrf' });

// ── JD Approvals (position approval history) ─────
// db.Position.hasMany(db.JdApproval, { foreignKey: 'position_id', as: 'jd_approvals' });
// db.JdApproval.belongsTo(db.Position, { foreignKey: 'position_id', as: 'position' });
// db.JdApproval.belongsTo(db.User, { foreignKey: 'approver_id', as: 'approver' });

module.exports = db;