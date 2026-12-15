const { Op } = require('sequelize');
const db = require('../models');
const { generateMrfNumber } = require('../utils/mrfNumber');
const { buildApprovalSteps } = require('../utils/approvalRouting');

async function listMrfs(
  user,
  { status, requestType, requestorId, positionId, limit = 50, offset = 0 } = {}
) {
  const where = {};

  const isAdmin = user.roles.includes('SuperAdmin') || user.roles.includes('SysAdmin');

  if (!isAdmin) {
    const dept = await db.Department.findByPk(user.department_id);
    const deptCode = dept?.code;

    where[Op.or] = [{ requestor_id: user.id }, { department_id: user.department_id }];

    if (deptCode === 'SBD') {
      where[Op.or].push(
        db.sequelize.literal(`EXISTS (
          SELECT 1 FROM mrf_approvals ma 
          WHERE ma.mrf_id = Mrf.id 
            AND ma.decision = 'Pending' 
            AND ma.step = Mrf.current_step 
            AND ma.cycle = (SELECT MAX(cycle) FROM mrf_approvals WHERE mrf_id = Mrf.id)
            AND ma.role = 'Sales'
        )`)
      );
    } else if (deptCode === 'HR') {
      where[Op.or].push(
        db.sequelize.literal(`EXISTS (
          SELECT 1 FROM mrf_approvals ma 
          WHERE ma.mrf_id = Mrf.id 
            AND ma.decision = 'Pending' 
            AND ma.step = Mrf.current_step 
            AND ma.cycle = (SELECT MAX(cycle) FROM mrf_approvals WHERE mrf_id = Mrf.id)
            AND ma.role = 'HR Head'
        )`)
      );
    } else if (deptCode === 'FIN') {
      where[Op.or].push(
        db.sequelize.literal(`EXISTS (
          SELECT 1 FROM mrf_approvals ma 
          WHERE ma.mrf_id = Mrf.id 
            AND ma.decision = 'Pending' 
            AND ma.step = Mrf.current_step 
            AND ma.cycle = (SELECT MAX(cycle) FROM mrf_approvals WHERE mrf_id = Mrf.id)
            AND ma.role = 'Finance Head'
        )`)
      );
    } else if (deptCode === 'REC') {
      where[Op.or].push(
        db.sequelize.literal(`EXISTS (
          SELECT 1 FROM mrf_approvals ma 
          WHERE ma.mrf_id = Mrf.id 
            AND ma.decision = 'Pending' 
            AND ma.step = Mrf.current_step 
            AND ma.cycle = (SELECT MAX(cycle) FROM mrf_approvals WHERE mrf_id = Mrf.id)
            AND ma.role = 'Recruitment'
        )`)
      );
    }
  }

  if (status) where.status = status;
  if (requestType) where.request_type = requestType;
  if (positionId) where.position_id = positionId;
  if (requestorId && isAdmin) where.requestor_id = requestorId;

  const { rows, count } = await db.Mrf.findAndCountAll({
    where,
    include: [
      { model: db.Position, as: 'position', attributes: ['id', 'job_id', 'job_title'] },
      { model: db.User, as: 'requestor', attributes: ['id', 'name', 'eid', 'email'] },
    ],
    order: [['created_at', 'DESC']],
    limit: Number(limit),
    offset: Number(offset),
  });

  return { mrfs: rows, total: count };
}

async function getMrf(id, user) {
  const mrf = await db.Mrf.findByPk(id, {
    include: [
      { model: db.Position, as: 'position' },
      { model: db.User, as: 'requestor', attributes: ['id', 'name', 'eid', 'email'] },
      {
        model: db.Department,
        as: 'department',
        attributes: ['id', 'name'],
      },
      { model: db.User, as: 'replaced_employee', attributes: ['id', 'name', 'eid', 'email'] },
      { model: db.MrfSite, as: 'sites' },
      {
        model: db.MrfApproval,
        as: 'approvals',
        include: [{ model: db.User, as: 'approver', attributes: ['id', 'name', 'eid', 'email'] }],
      },
      { model: db.MrfAttachment, as: 'attachments' },
      // BAGONG INCLUDE PARA SA MULTIPLE REASON ATTACHMENTS
      { model: db.MrfReasonAttachment, as: 'reason_attachments' },
    ],
    order: [
      [{ model: db.MrfApproval, as: 'approvals' }, 'cycle', 'ASC'],
      [{ model: db.MrfApproval, as: 'approvals' }, 'step', 'ASC'],
    ],
  });

  if (!mrf) {
    const err = new Error('MRF not found');
    err.statusCode = 404;
    throw err;
  }

  if (user) {
    const isAdmin = user.roles.includes('SuperAdmin') || user.roles.includes('SysAdmin');
    const isRequestor = mrf.requestor_id === user.id;
    const isSameDept = mrf.department_id === user.department_id;

    const latestCycle = mrf.approvals?.length
      ? Math.max(...mrf.approvals.map((a) => a.cycle ?? 1))
      : 1;
    const currentStep = mrf.approvals?.find(
      (a) => a.cycle === latestCycle && a.step === mrf.current_step && a.decision === 'Pending'
    );

    let isCurrentApprover = false;
    if (currentStep && mrf.status !== 'Draft' && mrf.status !== 'Approved') {
      const eligibility = await checkApproverEligibility(user, currentStep, mrf);
      isCurrentApprover = eligibility.canApprove;
    }

    const hasActed = mrf.approvals?.some((a) => a.approver_id === user.id);

    if (!isAdmin && !isRequestor && !isSameDept && !isCurrentApprover && !hasActed) {
      const err = new Error('You do not have permission to view this MRF');
      err.statusCode = 403;
      throw err;
    }
  }

  return mrf;
}

async function validateMrfPayload(data, position) {
  const {
    request_type,
    date_needed,
    sites,
    replaced_employee_eid,
    is_backfill,
    internal_movement_type,
    employment_type,
    hiring_type,
  } = data;

  if (!position.is_active || position.jd_status !== 'Approved') {
    const err = new Error('Cannot request headcount for an archived or unapproved position.');
    err.statusCode = 400;
    throw err;
  }

  if (date_needed) {
    const selectedDate = new Date(date_needed);

    if (isNaN(selectedDate.getTime())) {
      const err = new Error('Invalid date format.');
      err.statusCode = 400;
      throw err;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      const err = new Error('Date needed cannot be in the past.');
      err.statusCode = 400;
      throw err;
    }
  }

  const validMovementTypes = ['Internal Movement', 'Direct Hire', 'Outsourced Manpower'];
  if (internal_movement_type && !validMovementTypes.includes(internal_movement_type)) {
    const err = new Error('Invalid internal_movement_type.');
    err.statusCode = 400;
    throw err;
  }

  const validEmploymentTypes = ['Probationary', 'Project-based', 'Contractual', 'Reliever'];
  if (employment_type && !validEmploymentTypes.includes(employment_type)) {
    const err = new Error('Invalid employment_type.');
    err.statusCode = 400;
    throw err;
  }

  const validHiringTypes = ['Direct', 'Outsourced'];
  if (hiring_type && !validHiringTypes.includes(hiring_type)) {
    const err = new Error('Invalid hiring_type.');
    err.statusCode = 400;
    throw err;
  }

  const parsedBackfill = is_backfill === true || is_backfill === 'true';
  if (parsedBackfill && request_type !== 'Replacement') {
    const err = new Error('Backfill MRFs must be Replacement type.');
    err.statusCode = 400;
    throw err;
  }

  if (!Array.isArray(sites) || sites.length === 0) {
    const err = new Error('At least one site is required.');
    err.statusCode = 400;
    throw err;
  }
  const seenSites = new Set();
  for (const s of sites) {
    const headcountNum = Number(s.headcount);
    if (!s.site || !Number.isInteger(headcountNum) || headcountNum < 1) {
      const err = new Error('Each site needs a name and headcount of at least 1.');
      err.statusCode = 400;
      throw err;
    }
    if (seenSites.has(s.site)) {
      const err = new Error(`Duplicate site: ${s.site}`);
      err.statusCode = 400;
      throw err;
    }
    seenSites.add(s.site);
  }

  let replaced_employee_id = null;
  if (request_type === 'Replacement') {
    if (!replaced_employee_eid) {
      const err = new Error('replaced_employee_eid is required for Replacement.');
      err.statusCode = 400;
      throw err;
    }
    const replacedUser = await db.User.findOne({ where: { eid: replaced_employee_eid } });
    if (!replacedUser) {
      const err = new Error(`No user found with EID: ${replaced_employee_eid}`);
      err.statusCode = 404;
      throw err;
    }
    replaced_employee_id = replacedUser.id;
  }

  return { replaced_employee_id, parsedBackfill };
}

async function createMrf(data, userId, files = []) {
  const {
    request_type,
    position_id,
    date_needed,
    reason,
    replaced_last_day,
    internal_movement_type,
    employment_type,
    hiring_type,
  } = data;

  if (!request_type || !position_id) {
    const err = new Error('request_type and position_id are required');
    err.statusCode = 400;
    throw err;
  }

  if (!['Additional', 'New Position', 'Replacement'].includes(request_type)) {
    const err = new Error('Invalid request_type');
    err.statusCode = 400;
    throw err;
  }

  const position = await db.Position.findByPk(position_id);
  if (!position) {
    const err = new Error('Position not found');
    err.statusCode = 404;
    throw err;
  }

  const { replaced_employee_id, parsedBackfill } = await validateMrfPayload(data, position);

  const mrf_number = await generateMrfNumber();

  const mrf = await db.sequelize.transaction(async (t) => {
    const created = await db.Mrf.create(
      {
        mrf_number,
        request_type,
        position_id,
        requestor_id: userId,
        department_id: position.department_id,
        business_unit: position.business_unit,
        campaign: position.campaign,
        rank: position.rank,
        pay_band: position.pay_band,
        hiring_track: position.hiring_track,
        equipment_kit: position.equipment_kit,
        date_needed: date_needed || null,
        reason: reason || null,
        internal_movement_type: internal_movement_type || null,
        employment_type: employment_type || null,
        hiring_type: hiring_type || null,
        replaced_employee_id,
        replaced_last_day: replaced_last_day || null,
        status: 'Draft',
        current_step: 0,
        total_steps: 0,
        is_backfill: parsedBackfill,
      },
      { transaction: t }
    );

    await db.MrfSite.bulkCreate(
      data.sites.map((s) => ({
        mrf_id: created.id,
        site: s.site,
        headcount: Number(s.headcount),
        filled: 0,
      })),
      { transaction: t, validate: true }
    );

    // Save multiple attachments kung meron
    if (files && files.length > 0) {
      const attachments = files.map((file) => ({
        mrf_id: created.id,
        file_path:
          file.path.split('uploads' + require('path').sep).length > 1
            ? 'uploads/' +
              file.path
                .split('uploads' + require('path').sep)[1]
                .split(require('path').sep)
                .join('/')
            : file.path.split(require('path').sep).join('/'),
        original_name: file.originalname,
        file_size: file.size,
        mime_type: file.mimetype,
      }));
      await db.MrfReasonAttachment.bulkCreate(attachments, { transaction: t });
    }

    return created;
  });

  return getMrf(mrf.id);
}

async function submitMrf(id, userId) {
  const mrf = await db.Mrf.findByPk(id);
  if (!mrf) {
    const err = new Error('MRF not found');
    err.statusCode = 404;
    throw err;
  }

  if (mrf.requestor_id !== userId) {
    const err = new Error('Only the requestor can submit this MRF');
    err.statusCode = 403;
    throw err;
  }

  if (mrf.status !== 'Draft' && mrf.status !== 'Returned') {
    const err = new Error(`Cannot submit MRF in status: ${mrf.status}`);
    err.statusCode = 400;
    throw err;
  }

  const steps = buildApprovalSteps(mrf.request_type);

  await db.sequelize.transaction(async (t) => {
    const maxCycle =
      (await db.MrfApproval.max('cycle', {
        where: { mrf_id: id },
        transaction: t,
      })) || 0;
    const nextCycle = maxCycle + 1;

    await db.MrfApproval.bulkCreate(
      steps.map((s) => ({
        mrf_id: id,
        step: s.step,
        role: s.role,
        decision: 'Pending',
        cycle: nextCycle,
      })),
      { transaction: t, validate: true }
    );

    mrf.status = 'Submitted';
    mrf.current_step = 1;
    mrf.total_steps = steps.length;
    await mrf.save({ transaction: t });
  });

  return getMrf(mrf.id);
}

async function decideMrf(id, user, { decision, remarks }) {
  if (!['Approved', 'Returned', 'Rejected'].includes(decision)) {
    const err = new Error('decision must be Approved, Returned, or Rejected');
    err.statusCode = 400;
    throw err;
  }

  if ((decision === 'Returned' || decision === 'Rejected') && (!remarks || !remarks.trim())) {
    const err = new Error('Remarks are required when returning or rejecting');
    err.statusCode = 400;
    throw err;
  }

  const mrf = await db.Mrf.findByPk(id);
  if (!mrf) {
    const err = new Error('MRF not found');
    err.statusCode = 404;
    throw err;
  }

  if (mrf.status !== 'Submitted' && mrf.status !== 'In Review') {
    const err = new Error(`Cannot decide on MRF in status: ${mrf.status}`);
    err.statusCode = 400;
    throw err;
  }

  const latestCycle = await db.MrfApproval.max('cycle', {
    where: { mrf_id: id },
  });

  const current = await db.MrfApproval.findOne({
    where: {
      mrf_id: id,
      cycle: latestCycle,
      step: mrf.current_step,
      decision: 'Pending',
    },
  });

  if (!current) {
    const err = new Error('Current approval step not found');
    err.statusCode = 500;
    throw err;
  }

  if (current.decision !== 'Pending') {
    const err = new Error('This step is already decided');
    err.statusCode = 400;
    throw err;
  }

  if (user.id === mrf.requestor_id) {
    let isBlocked = false;

    if (user.position === 'Assistant Manager') {
      const higher = await db.User.findOne({
        where: {
          department_id: mrf.department_id,
          position: ['Manager', 'Senior Manager'],
          is_active: true,
        },
      });
      if (higher) isBlocked = true;
    } else if (user.position === 'Manager') {
      const higher = await db.User.findOne({
        where: { department_id: mrf.department_id, position: 'Senior Manager', is_active: true },
      });
      if (higher) isBlocked = true;
    }

    if (isBlocked) {
      const err = new Error(
        'You cannot approve your own request. Please wait for a higher position.'
      );
      err.statusCode = 403;
      throw err;
    }
  }

  const { canApprove, reason } = await checkApproverEligibility(user, current, mrf);
  if (!canApprove) {
    const err = new Error(reason || 'You are not authorized to approve at this step');
    err.statusCode = 403;
    throw err;
  }

  await db.sequelize.transaction(async (t) => {
    await current.reload({ transaction: t, lock: t.LOCK.UPDATE });

    if (current.decision !== 'Pending') {
      const err = new Error('This step is already decided');
      err.statusCode = 400;
      throw err;
    }

    current.decision = decision;
    current.approver_id = user.id;
    current.remarks = remarks || null;
    current.decided_at = new Date();
    await current.save({ transaction: t });

    if (decision === 'Returned') {
      mrf.status = 'Returned';
    } else if (decision === 'Rejected') {
      mrf.status = 'Rejected';
    } else if (decision === 'Approved') {
      if (mrf.current_step >= mrf.total_steps) {
        mrf.status = 'Approved';
      } else {
        mrf.status = 'In Review';
        mrf.current_step += 1;
      }
    }

    await mrf.save({ transaction: t });
  });

  return getMrf(mrf.id);
}

async function checkApproverEligibility(user, step, mrf) {
  if (user.roles.includes('SysAdmin')) {
    if (user.id !== mrf.requestor_id) {
      return {
        canApprove: false,
        reason: 'SysAdmins can only approve their own requests',
      };
    }
  }

  if (user.id === mrf.requestor_id) {
    let isBlocked = false;

    if (user.position === 'Assistant Manager') {
      const higher = await db.User.findOne({
        where: {
          department_id: mrf.department_id,
          position: ['Manager', 'Senior Manager'],
          is_active: true,
        },
      });
      if (higher) isBlocked = true;
    } else if (user.position === 'Manager') {
      const higher = await db.User.findOne({
        where: { department_id: mrf.department_id, position: 'Senior Manager', is_active: true },
      });
      if (higher) isBlocked = true;
    }

    if (isBlocked) {
      return {
        canApprove: false,
        reason: 'You cannot approve your own request. Please wait for a higher position.',
      };
    }
  }

  const dept = await db.Department.findByPk(user.department_id);

  if (step.role === 'Manager') {
    if (
      (user.position === 'Manager' || user.position === 'Senior Manager') &&
      user.department_id === mrf.department_id
    ) {
      return { canApprove: true };
    }
    if (user.position === 'Assistant Manager' && user.id === mrf.requestor_id) {
      return { canApprove: true };
    }
    return {
      canApprove: false,
      reason: 'Only the Manager from the requesting department can approve here',
    };
  }

  if (step.role === 'Sales') {
    if (user.position === 'Manager' && dept?.code === 'SBD') {
      return { canApprove: true };
    }
    return { canApprove: false, reason: 'Only the Sales Manager can approve here' };
  }

  if (step.role === 'HR Head') {
    if (user.position === 'Manager' && dept?.code === 'HR') {
      return { canApprove: true };
    }
    return { canApprove: false, reason: 'Only the HR Head can approve here' };
  }

  if (step.role === 'Finance Head') {
    if (user.position === 'Manager' && dept?.code === 'FIN') {
      return { canApprove: true };
    }
    return { canApprove: false, reason: 'Only the Finance Head can approve here' };
  }

  if (step.role === 'Recruitment') {
    if (
      (user.position === 'Manager' || user.position === 'Recruitment Head') &&
      dept?.code === 'REC'
    ) {
      return { canApprove: true };
    }
    return { canApprove: false, reason: 'Only the Recruitment Head can approve here' };
  }

  return { canApprove: false, reason: 'Unknown approver role' };
}

async function updateMrf(id, data, userId, files = []) {
  const {
    request_type,
    position_id,
    date_needed,
    reason,
    replaced_last_day,
    internal_movement_type,
    employment_type,
    hiring_type,
  } = data;

  const mrf = await db.Mrf.findByPk(id);
  if (!mrf) {
    const err = new Error('MRF not found');
    err.statusCode = 404;
    throw err;
  }

  if (mrf.requestor_id !== userId) {
    const err = new Error('Only the requestor can update this MRF');
    err.statusCode = 403;
    throw err;
  }

  if (mrf.status !== 'Returned' && mrf.status !== 'Draft') {
    const err = new Error(`Cannot edit MRF in status: ${mrf.status}`);
    err.statusCode = 400;
    throw err;
  }

  const position = await db.Position.findByPk(position_id);
  if (!position) {
    const err = new Error('Position not found');
    err.statusCode = 404;
    throw err;
  }

  const { replaced_employee_id, parsedBackfill } = await validateMrfPayload(data, position);

  await db.sequelize.transaction(async (t) => {
    mrf.request_type = request_type;
    mrf.position_id = position_id;
    mrf.department_id = position.department_id;
    mrf.business_unit = position.business_unit;
    mrf.campaign = position.campaign;
    mrf.rank = position.rank;
    mrf.pay_band = position.pay_band;
    mrf.hiring_track = position.hiring_track;
    mrf.equipment_kit = position.equipment_kit;
    mrf.date_needed = date_needed || null;
    mrf.reason = reason || null;
    // NOTE: reason_attachment (single column) is now deprecated in favor of mrf_reason_attachments table
    mrf.internal_movement_type = internal_movement_type || null;
    mrf.employment_type = employment_type || null;
    mrf.hiring_type = hiring_type || null;
    mrf.replaced_employee_id = replaced_employee_id;
    mrf.replaced_last_day = replaced_last_day || null;
    mrf.is_backfill = parsedBackfill;
    mrf.status = 'Draft';
    mrf.current_step = 0;
    mrf.total_steps = 0;
    await mrf.save({ transaction: t });

    await db.MrfSite.destroy({ where: { mrf_id: id }, transaction: t });
    await db.MrfSite.bulkCreate(
      data.sites.map((s) => ({
        mrf_id: mrf.id,
        site: s.site,
        headcount: Number(s.headcount),
        filled: 0,
      })),
      { transaction: t, validate: true }
    );

    // Save new attachments kung meron (hindi dine-delete ang existing, dinadagdag lang)
    if (files && files.length > 0) {
      const attachments = files.map((file) => ({
        mrf_id: mrf.id,
        file_path:
          file.path.split('uploads' + require('path').sep).length > 1
            ? 'uploads/' +
              file.path
                .split('uploads' + require('path').sep)[1]
                .split(require('path').sep)
                .join('/')
            : file.path.split(require('path').sep).join('/'),
        original_name: file.originalname,
        file_size: file.size,
        mime_type: file.mimetype,
      }));
      await db.MrfReasonAttachment.bulkCreate(attachments, { transaction: t });
    }
  });

  return getMrf(mrf.id);
}

module.exports = {
  listMrfs,
  getMrf,
  createMrf,
  updateMrf,
  submitMrf,
  decideMrf,
};
