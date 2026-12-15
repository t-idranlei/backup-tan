const { Op } = require('sequelize');
const db = require('../models');
const { DEPARTMENTS } = require('../utils/constants');
// const { buildJdApprovalSteps } = require('../utils/approvalRouting');
const { getAccessLevel } = require('../utils/constants');

async function listJds({ jdStatus, department_id, limit = 50, offset = 0 } = {}) {
  const where = {};

  if (jdStatus) {
    where.jd_status = jdStatus;
  } else {
    // M6: Removed 'Returned' because the ENUM is only Draft, For Approval, Approved, Rejected
    where.jd_status = { [Op.in]: ['Draft', 'For Approval', 'Rejected'] };
  }

  // M6: Use department_id (the actual column)
  if (department_id) where.department_id = department_id;

  const { rows, count } = await db.Position.findAndCountAll({
    where,
    include: [
      { model: db.User, as: 'requester', attributes: ['id', 'name', 'eid', 'email'] },
      { model: db.Position, as: 'reports_to', attributes: ['id', 'job_id', 'job_title'] },
    ],
    order: [['created_at', 'DESC']],
    limit: Number(limit),
    offset: Number(offset),
  });

  return { jds: rows, total: count };
}

async function getJd(id) {
  const jd = await db.Position.findByPk(id, {
    include: [
      { model: db.User, as: 'requester', attributes: ['id', 'name', 'eid', 'email'] },
      { model: db.Position, as: 'reports_to', attributes: ['id', 'job_id', 'job_title'] },
      {
        model: db.Department,
        as: 'department',
        attributes: ['id', 'name', 'code'],
        include: [{ model: db.User, as: 'head', attributes: ['id', 'name', 'email'] }], // <-- IDINAGDAG
      },
    ],
  });

  if (!jd) {
    const err = new Error('JD not found');
    err.statusCode = 404;
    throw err;
  }
  return jd;
}

async function generateJobId() {
  const prefix = 'EQ-POS-';

  // M18 Fix: Sort numerically using CAST to prevent collisions when hitting 4 digits
  const [results] = await db.sequelize.query(
    `SELECT job_id FROM positions WHERE job_id LIKE '${prefix}%' 
     ORDER BY CAST(SUBSTRING_INDEX(job_id, '-', -1) AS UNSIGNED) DESC LIMIT 1`
  );
  const last = results[0];

  let nextSeq = 1;
  if (last && last.job_id) {
    const parts = last.job_id.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  return `${prefix}${nextSeq}`;
}

async function assertReportsToExists(reportsToId) {
  if (!reportsToId) return;
  const target = await db.Position.findByPk(reportsToId, { attributes: ['id'] });
  if (!target) {
    const err = new Error('Selected "Reports to" position does not exist');
    err.statusCode = 400;
    throw err;
  }
}

function parseQuantity(quantity) {
  const qty = Number(quantity) || 1;
  if (qty < 1) {
    const err = new Error('Number of positions must be at least 1');
    err.statusCode = 400;
    throw err;
  }
  return qty;
}

async function createJd(data, userId, userPosition, userDepartmentId) {
  const {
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
    role_summary,
    key_responsibilities,
    min_education,
    experience,
    skills,
    quantity,
  } = data;

  if (!job_title || !department_id) {
    const err = new Error('job_title and department_id are required');
    err.statusCode = 400;
    throw err;
  }

  const accessLevel = getAccessLevel(userPosition);
  if (accessLevel !== 'L3' && accessLevel !== 'L4') {
    const err = new Error('Only L3 or L4 users can create JDs.');
    err.statusCode = 403;
    throw err;
  }

  let needsApproval = false;

  if (accessLevel === 'L3') {
    // L3 (Assistant Manager) always needs L4 (Manager) approval
    needsApproval = true;
  } else if (accessLevel === 'L4') {
    if (userPosition === 'Manager') {
      // C4 & N15 Fix: Check the JD's department, and prevent cross-dept auto-approve
      const isCrossDept = Number(data.department_id) !== userDepartmentId;
      const seniorManagerExists = await db.User.findOne({
        where: {
          department_id: data.department_id,
          position: 'Senior Manager',
          is_active: true,
        },
      });

      if (isCrossDept || seniorManagerExists) {
        needsApproval = true; // <-- Ito na yung tamang variable
      }
    }
    // If userPosition === 'Senior Manager', needsApproval remains false (self-approve)
  }

  const jobId = needsApproval ? `DRAFT-${Date.now()}` : await generateJobId();

  const jd = await db.Position.create({
    job_id: jobId,
    job_title,
    department_id,
    business_unit: business_unit || null,
    services: services || null,
    campaign: campaign || null,
    rank: rank || null,
    pay_band: pay_band || null,
    reports_to_id: reports_to_id || null,
    hiring_track: hiring_track || null,
    equipment_kit: equipment_kit || null,
    role_summary: role_summary || null,
    key_responsibilities: key_responsibilities || null,
    min_education: min_education || null,
    experience: experience || null,
    skills: skills || null,
    endorser: data.endorser || null,
    immediate_supervisor: data.immediate_supervisor || null,
    supervises: data.supervises || null,
    coordinates_with: data.coordinates_with || null,
    requested_by: userId,
    quantity: parseQuantity(data.quantity),
    is_active: !needsApproval,
    jd_status: needsApproval ? 'For Approval' : 'Approved',
  });

  return getJd(jd.id);
}

async function updateJd(id, data, user) {
  const jd = await db.Position.findByPk(id);
  if (!jd) {
    const err = new Error('JD not found');
    err.statusCode = 404;
    throw err;
  }

  const isOwner = jd.requested_by === user.id;
  const isSameDeptL4 =
    user.department_id === jd.department_id &&
    ['Manager', 'Senior Manager'].includes(user.position);

  if (!isOwner && !isSameDeptL4 && !user.roles.includes('SysAdmin')) {
    const err = new Error('You can only edit JDs in your department or ones you created.');
    err.statusCode = 403;
    throw err;
  }

  const oldTitle = jd.job_title;
  const oldQuantity = jd.quantity;
  const oldDept = jd.department_id;

  // N2 Fix: Restore the original field loop
  const allowed = [
    'job_title',
    'department_id',
    'business_unit',
    'services',
    'campaign',
    'rank',
    'pay_band',
    'hiring_track',
    'equipment_kit',
    'quantity',
    'role_summary',
    'key_responsibilities',
    'min_education',
    'experience',
    'skills',
    'supervises',
    'coordinates_with',
    'endorser',
    'immediate_supervisor',
    'reports_to_id',
  ];

  allowed.forEach((field) => {
    if (data[field] !== undefined) {
      if (field === 'quantity') {
        jd.quantity = parseQuantity(data.quantity);
      } else {
        jd[field] = data[field];
      }
    }
  });

  const titleChanged = data.job_title && data.job_title !== oldTitle;
  const qtyChanged = data.quantity !== undefined && Number(data.quantity) !== oldQuantity;
  const deptChanged = data.department_id && data.department_id !== oldDept; // <-- Add this
  const isL3 = user.position === 'Assistant Manager';

  // N11 Fix: L3 edits always trigger re-approval. Higher-ups trigger on title/qty change.
  if ((titleChanged || qtyChanged || deptChanged || isL3) && jd.jd_status === 'Approved') {
    if (user.position !== 'Senior Manager') {
      const higherUpExists = await db.User.findOne({
        where: {
          department_id: jd.department_id,
          position:
            user.position === 'Manager' ? ['Senior Manager'] : ['Manager', 'Senior Manager'],
          is_active: true,
          id: { [Op.ne]: user.id },
        },
      });
      if (higherUpExists || isL3) {
        jd.jd_status = 'For Approval';
        jd.is_active = false;
      }
    }
  }

  // Restore Submit Logic
  if (data.submit && ['Draft', 'Rejected'].includes(jd.jd_status)) {
    jd.jd_status = 'For Approval';
  }

  await jd.save();
  return getJd(jd.id);
}

// async function submitJd(id, userId) {
//   const jd = await db.Position.findByPk(id);
//   if (!jd) {
//     const err = new Error('JD not found');
//     err.statusCode = 404;
//     throw err;
//   }

//   if (jd.requested_by !== userId) {
//     const err = new Error('Only the creator can submit this JD');
//     err.statusCode = 403;
//     throw err;
//   }

//   if (jd.jd_status !== 'Draft' && jd.jd_status !== 'Returned') {
//     const err = new Error(`Cannot submit JD in status: ${jd.jd_status}`);
//     err.statusCode = 400;
//     throw err;
//   }

//   const steps = buildJdApprovalSteps();

//   await db.JdApproval.destroy({ where: { position_id: id } });

//   await db.JdApproval.bulkCreate(
//     steps.map((s) => ({
//       position_id: id,
//       step: s.step,
//       role: s.role,
//       decision: 'Pending',
//     }))
//   );

//   jd.jd_status = 'For Approval';
//   await jd.save();

//   return getJd(jd.id);
// }

// async function decideJd(id, user, { decision, remarks }) {
//   if (!['Approved', 'Returned', 'Rejected'].includes(decision)) {
//     const err = new Error('decision must be Approved, Returned, or Rejected');
//     err.statusCode = 400;
//     throw err;
//   }

//   if ((decision === 'Returned' || decision === 'Rejected') && (!remarks || !remarks.trim())) {
//     const err = new Error('Remarks are required when returning or rejecting');
//     err.statusCode = 400;
//     throw err;
//   }

//   const jd = await db.Position.findByPk(id);
//   if (!jd) {
//     const err = new Error('JD not found');
//     err.statusCode = 404;
//     throw err;
//   }

//   if (jd.jd_status !== 'For Approval') {
//     const err = new Error(`Cannot decide on JD in status: ${jd.jd_status}`);
//     err.statusCode = 400;
//     throw err;
//   }

//   const currentStep = await db.JdApproval.findOne({
//     where: { position_id: id, decision: 'Pending' },
//     order: [['step', 'ASC']],
//   });

//   if (!currentStep) {
//     const err = new Error('No pending approval step found');
//     err.statusCode = 500;
//     throw err;
//   }

//   const { canApprove, reason } = await checkJdApproverEligibility(user, currentStep, jd);
//   if (!canApprove) {
//     const err = new Error(reason || 'You are not authorized to approve at this step');
//     err.statusCode = 403;
//     throw err;
//   }

//   currentStep.decision = decision;
//   currentStep.approver_id = user.id;
//   currentStep.remarks = remarks || null;
//   currentStep.decided_at = new Date();
//   await currentStep.save();

//   if (decision === 'Returned') {
//     jd.jd_status = 'Returned';
//   } else if (decision === 'Rejected') {
//     jd.jd_status = 'Rejected';
//   } else if (decision === 'Approved') {
//     const remaining = await db.JdApproval.count({
//       where: { position_id: id, decision: 'Pending' },
//     });

//     if (remaining === 0) {
//       // Final approval — generate real job_id
//       const realJobId = await generateJobId();
//       jd.job_id = realJobId;
//       jd.jd_status = 'Approved';
//       jd.is_active = true;
//     }
//   }

//   await jd.save();
//   return getJd(jd.id);
// }

// async function checkJdApproverEligibility(user, step, jd) {
//   if (user.roles.includes('SysAdmin')) return { canApprove: true };

//   if (step.role === 'Manager') {
//     if (user.position === 'Manager' && user.department === jd.department) {
//       return { canApprove: true };
//     }
//     return { canApprove: false, reason: 'Only the requesting department Manager can approve here' };
//   }

//   const roleToDept = {
//     Sales: 'Sales&BD',
//     Finance: 'Finance',
//     HR: 'HR',
//   };

//   const requiredDept = roleToDept[step.role];
//   if (!requiredDept) {
//     return { canApprove: false, reason: `Unknown approver role: ${step.role}` };
//   }

//   const isHead = user.position === 'Manager' || user.position === 'Recruitment Head';
//   if (isHead && user.department === requiredDept) {
//     return { canApprove: true };
//   }

//   return {
//     canApprove: false,
//     reason: `Only the ${step.role} Manager can approve here`,
//   };
// }

async function approveJd(id, user) {
  const accessLevel = getAccessLevel(user.position);
  if (accessLevel !== 'L4') {
    const err = new Error('Only L4 can approve JDs.');
    err.statusCode = 403;
    throw err;
  }

  const jd = await db.Position.findByPk(id);
  if (!jd) {
    const err = new Error('JD not found');
    err.statusCode = 404;
    throw err;
  }

  if (jd.jd_status !== 'For Approval') {
    const err = new Error(`Cannot approve JD in status: ${jd.jd_status}`);
    err.statusCode = 400;
    throw err;
  }

  // 1. Self-Approval Check (C4)
  if (jd.requested_by === user.id) {
    const err = new Error('You cannot approve your own JD.');
    err.statusCode = 403;
    throw err;
  }

  // 2. Department Lock (C4)
  if (user.department_id !== jd.department_id) {
    const err = new Error('You can only approve JDs within your own department.');
    err.statusCode = 403;
    throw err;
  }

  // 3. Senior Manager Override (C4)
  // If a Senior Manager exists in this department, ONLY they can approve.
  if (user.position === 'Manager') {
    const seniorManagerExists = await db.User.findOne({
      where: {
        department_id: jd.department_id,
        position: 'Senior Manager',
        is_active: true,
      },
    });

    if (seniorManagerExists) {
      const err = new Error('Only the Senior Manager can approve this JD.');
      err.statusCode = 403;
      throw err;
    }
  }

  if (jd.job_id.startsWith('DRAFT-')) {
    jd.job_id = await generateJobId();
  }

  jd.jd_status = 'Approved';
  jd.is_active = true;
  await jd.save();

  return getJd(jd.id);
}

module.exports = {
  listJds,
  getJd,
  createJd,
  updateJd,
  // submitJd,
  // decideJd,
  approveJd,
};
