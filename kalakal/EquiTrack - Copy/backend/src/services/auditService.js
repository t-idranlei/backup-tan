const { AuditLog } = require('../models');

async function log({ userId, action, entityType, entityId, oldValue, newValue, req, status = 'success', errorMessage = null }) {
  try {
    await AuditLog.create({
      user_id: userId || null,
      action,
      entity_type: entityType || null,
      entity_id: entityId || null,
      old_value: oldValue || null,
      new_value: newValue || null,
      ip_address: req?.ip || null,
      user_agent: req?.headers?.['user-agent']?.slice(0, 255) || null,
      status,
      error_message: errorMessage,
    });
  } catch (err) {
    console.error('[audit] failed to write log:', err.message);
  }
}

module.exports = { log };