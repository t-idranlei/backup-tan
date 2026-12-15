const mrfService = require('../services/mrf.service');
const response = require('../utils/response');

async function list(req, res, next) {
  try {
    const { status, requestType, requestorId, positionId, limit, offset } = req.query;

    const result = await mrfService.listMrfs(req.user, {
      status,
      requestType,
      requestorId,
      positionId,
      limit,
      offset,
    });
    return response.success(res, result, 'MRFs fetched');
  } catch (err) {
    return next(err);
  }
}

async function getOne(req, res, next) {
  try {
    // M9 Fix: Pass req.user
    const mrf = await mrfService.getMrf(req.params.id, req.user);
    return response.success(res, mrf, 'MRF fetched');
  } catch (err) {
    return next(err);
  }
}
async function create(req, res, next) {
  try {
    if (req.body.sites && typeof req.body.sites === 'string') {
      try {
        req.body.sites = JSON.parse(req.body.sites);
      } catch (e) {
        return response.badRequest(res, 'Invalid sites format. Must be valid JSON.');
      }
    }

    // req.files na ngayon (plural) dahil array
    const mrf = await mrfService.createMrf(req.body, req.user.id, req.files || []);
    return response.created(res, mrf, 'MRF created');
  } catch (err) {
    // Cleanup: delete all uploaded files kung may error
    if (req.files && Array.isArray(req.files)) {
      req.files.forEach((file) => {
        try {
          require('fs').unlinkSync(file.path);
        } catch (cleanupErr) {
          console.error('[mrf.controller] Cleanup failed:', cleanupErr.message);
        }
      });
    }
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    if (req.body.sites && typeof req.body.sites === 'string') {
      try {
        req.body.sites = JSON.parse(req.body.sites);
      } catch (e) {
        return response.badRequest(res, 'Invalid sites format. Must be valid JSON.');
      }
    }

    const mrf = await mrfService.updateMrf(req.params.id, req.body, req.user.id, req.files || []);
    return response.success(res, mrf, 'MRF updated');
  } catch (err) {
    if (req.files && Array.isArray(req.files)) {
      req.files.forEach((file) => {
        try {
          require('fs').unlinkSync(file.path);
        } catch (cleanupErr) {
          console.error('[mrf.controller] Cleanup failed:', cleanupErr.message);
        }
      });
    }
    return next(err);
  }
}

async function submit(req, res, next) {
  try {
    const mrf = await mrfService.submitMrf(req.params.id, req.user.id);
    return response.success(res, mrf, 'MRF submitted');
  } catch (err) {
    return next(err);
  }
}

async function decide(req, res, next) {
  try {
    const mrf = await mrfService.decideMrf(req.params.id, req.user, req.body);
    return response.success(res, mrf, `MRF ${req.body.decision}`);
  } catch (err) {
    return next(err);
  }
}

// async function uploadAttachment(req, res, next) {
//   try {
//     if (!req.file) {
//       return response.badRequest(res, 'No file uploaded. Field name must be "file".');
//     }

//     const kind = req.body.kind || 'Job Order Request';
//     const attachment = await mrfService.addAttachment(
//       req.params.id,
//       req.user.id,
//       req.file,
//       kind
//     );

//     return response.created(res, attachment, 'Attachment uploaded');
//   } catch (err) {
//     if (req.file && req.file.path) {
//       try {
//         require('fs').unlinkSync(req.file.path);
//       } catch (cleanupErr) {
//         console.error('[mrf.controller] Cleanup failed:', cleanupErr.message);
//       }
//     }
//     return next(err);
//   }
// }

// async function listAttachments(req, res, next) {
//   try {
//     const attachments = await mrfService.listAttachments(req.params.id);
//     return response.success(res, attachments, 'Attachments fetched');
//   } catch (err) {
//     return next(err);
//   }
// }

// async function removeAttachment(req, res, next) {
//   try {
//     const result = await mrfService.removeAttachment(
//       req.params.id,
//       req.params.attachmentId,
//       req.user.id
//     );
//     return response.success(res, result, 'Attachment removed');
//   } catch (err) {
//     return next(err);
//   }
// }

module.exports = { list, getOne, create, update, submit, decide };
