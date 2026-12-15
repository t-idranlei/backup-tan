const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');
const db = require('../models');
const { DEPARTMENTS } = require('../utils/constants');

/**
 * List positions with optional filters + pagination.
 * By default, only active positions. Pass includeArchived: true to see all.
 */
async function listPositions({
  department_id,
  campaign,
  includeArchived = false,
  search,
  limit = 50,
  offset = 0,
} = {}) {
  const where = {};

  if (includeArchived !== true && includeArchived !== 'true') {
    where.is_active = true;
  }
  if (department_id) {
    where.department_id = department_id;
  }
  if (campaign) {
    where.campaign = campaign;
  }
  if (search) {
    where.job_title = { [Op.like]: `%${search}%` };
  }

  const { rows, count } = await db.Position.findAndCountAll({
    where,
    include: [
      {
        model: db.User,
        as: 'requester',
        attributes: ['id', 'name', 'eid', 'email'],
      },
      {
        model: db.Department,
        as: 'department',
        attributes: ['id', 'name', 'code'],
      },
      {
        model: db.Position,
        as: 'reports_to',
        attributes: ['id', 'job_title'],
      },
    ],
    order: [['created_at', 'DESC']],
    limit: Number(limit),
    offset: Number(offset),
  });

  return { positions: rows, total: count };
}

/**
 * Get a single position by ID.
 */
async function getPosition(id) {
  const position = await db.Position.findByPk(id, {
    include: [
      { model: db.User, as: 'requester', attributes: ['id', 'name', 'eid', 'email'] },
      { model: db.Department, as: 'department', attributes: ['id', 'name', 'code'] },
      { model: db.Position, as: 'reports_to', attributes: ['id', 'job_title'] }, // <-- IDINAGDAG
    ],
  });

  if (!position) {
    const err = new Error('Position not found');
    err.statusCode = 404;
    throw err;
  }
  return position;
}

/**
 * Create a new position.
 * Rules:
 *   - job_id must be unique
 *   - campaign required if department === 'Operations'
 */
async function createPosition(data, userId) {
  const {
    job_id,
    job_title,
    department_id,
    business_unit,
    services,
    campaign,
    rank,
    pay_band,
    reports_to_id,
    hiring_track,
    equipment_kit,
    quantity,
  } = data;

  // Required fields
  if (!job_id || !job_title || !department_id) {
    const err = new Error('job_id, job_title, and department_id are required');
    err.statusCode = 400;
    throw err;
  }

  // Department valid?
  const deptExists = await db.Department.findByPk(department_id);
  if (!deptExists) {
    const err = new Error(`Department not found: ${department_id}`);
    err.statusCode = 404;
    throw err;
  }

  // Unique job_id?
  const existing = await db.Position.findOne({ where: { job_id } });
  if (existing) {
    const err = new Error(`job_id "${job_id}" already exists`);
    err.statusCode = 409;
    throw err;
  }

  // Quantity validation
  const qty = Number(quantity) || 1;
  if (qty < 1) {
    const err = new Error('Quantity must be at least 1');
    err.statusCode = 400;
    throw err;
  }

  // Campaign rule (Operations requires campaign)
  if (deptExists.name === 'Operations' && !campaign) {
    const err = new Error('Campaign is required for Operations positions');
    err.statusCode = 400;
    throw err;
  }
  if (deptExists.name !== 'Operations' && campaign) {
    const err = new Error('Campaign is only allowed for Operations positions');
    err.statusCode = 400;
    throw err;
  }

  const position = await db.Position.create({
    job_id,
    job_title,
    department_id,
    business_unit: business_unit || null,
    services: services || null,
    campaign: deptExists.name === 'Operations' ? campaign : null,
    rank: rank || null,
    pay_band: pay_band || null,
    reports_to_id: reports_to_id || null,
    hiring_track: hiring_track || null,
    equipment_kit: equipment_kit || null,
    quantity: qty,
    requested_by: userId,
    is_active: true,
    jd_status: 'Approved',
  });

  return getPosition(position.id);
}

async function updatePosition(id, data, user) {
  const position = await db.Position.findByPk(id);
  if (!position) {
    const err = new Error('Position not found');
    err.statusCode = 404;
    throw err;
  }

  const oldTitle = position.job_title;
  const oldQuantity = position.quantity;

  const isSameDeptL4 =
    user.department_id === position.department_id &&
    ['Manager', 'Senior Manager', 'Recruitment Head'].includes(user.position);

  const canEdit =
    position.requested_by === user.id ||
    user.roles.includes('SuperAdmin') ||
    user.roles.includes('SysAdmin') ||
    isSameDeptL4;

  if (!canEdit) {
    const err = new Error('You can only edit positions you created');
    err.statusCode = 403;
    throw err;
  }

  const {
    job_title,
    department_id,
    business_unit,
    services,
    campaign,
    rank,
    pay_band,
    hiring_track,
    equipment_kit,
    quantity,
  } = data;

  if (department_id) {
    const deptExists = await db.Department.findByPk(department_id);
    if (!deptExists) {
      const err = new Error(`Department not found: ${department_id}`);
      err.statusCode = 404;
      throw err;
    }
    position.department_id = department_id;
  }

  if (job_title) position.job_title = job_title;

  const effectiveDept = department_id || position.department_id;
  const effectiveDepartment = await db.Department.findByPk(effectiveDept);
  if (effectiveDepartment?.name === 'Operations') {
    if (!campaign && !position.campaign) {
      const err = new Error('Campaign is required for Operations positions');
      err.statusCode = 400;
      throw err;
    }
    if (campaign) position.campaign = campaign;
  } else {
    position.campaign = null;
  }

  if (quantity !== undefined) {
    const qty = Number(quantity);
    if (qty < 1) {
      const err = new Error('Quantity must be at least 1');
      err.statusCode = 400;
      throw err;
    }
    position.quantity = qty;
  }

  const titleChanged = job_title && job_title !== oldTitle;
  const qtyChanged = quantity !== undefined && Number(quantity) !== oldQuantity;

  if ((titleChanged || qtyChanged) && position.jd_status === 'Approved') {
    position.jd_status = 'For Approval';
  }

  await position.save();
  return getPosition(position.id);
}

async function deletePosition(id, user, { hard = false } = {}) {
  const position = await db.Position.findByPk(id);
  if (!position) {
    const err = new Error('Position not found');
    err.statusCode = 404;
    throw err;
  }

  const isOwner = position.requested_by === user.id;
  const isAdmin = user.roles.includes('SuperAdmin') || user.roles.includes('SysAdmin');
  const isSameDeptL4 =
    user.department_id === position.department_id &&
    ['Manager', 'Senior Manager', 'Recruitment Head'].includes(user.position);

  if (hard && !isAdmin) {
    const err = new Error('Hard delete requires SuperAdmin or SysAdmin');
    err.statusCode = 403;
    throw err;
  }

  if (!hard && !isOwner && !isAdmin && !isSameDeptL4) {
    const err = new Error('You can only archive positions you created');
    err.statusCode = 403;
    throw err;
  }

  if (hard) {
    await position.destroy();
    return { deleted: true, id: position.id };
  }

  position.is_active = false;
  await position.save();
  return { archived: true, id: position.id, is_active: false };
}

async function attachJobDescription(id, filePath, user) {
  const position = await db.Position.findByPk(id);
  if (!position) {
    const err = new Error('Position not found');
    err.statusCode = 404;
    throw err;
  }

  const canUpload =
    position.requested_by === user.id ||
    user.roles.includes('SuperAdmin') ||
    user.roles.includes('SysAdmin');

  if (!canUpload) {
    const err = new Error('You can only upload JD for positions you created');
    err.statusCode = 403;
    throw err;
  }

  // M16: Delete the old file from disk before saving the new one
  if (position.job_description) {
    // Resolve the path (assuming uploads are saved at the project root)
    const oldFilePath = path.resolve(__dirname, '..', '..', position.job_description);

    // Check if file exists and delete it safely
    if (fs.existsSync(oldFilePath)) {
      try {
        fs.unlinkSync(oldFilePath);
      } catch (unlinkErr) {
        console.error('[M16] Failed to delete old PDF:', unlinkErr.message);
      }
    }
  }

  const normalized = filePath.split('\\').join('/');
  position.job_description = normalized;
  await position.save();

  return getPosition(position.id);
}

module.exports = {
  listPositions,
  getPosition,
  createPosition,
  updatePosition,
  deletePosition,
  attachJobDescription,
};
