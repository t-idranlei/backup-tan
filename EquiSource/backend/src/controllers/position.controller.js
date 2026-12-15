const path = require('path');
const fs = require('fs');
const positionService = require('../services/position.service');
const response = require('../utils/response');

async function list(req, res, next) {
  try {
    const { department_id, ...rest } = req.query;
    const result = await positionService.listPositions({
      ...rest,
      department_id: department_id ? Number(department_id) : undefined,
    });
    return response.success(res, result, 'Positions fetched');
  } catch (err) {
    return next(err);
  }
}
async function getOne(req, res, next) {
  try {
    const position = await positionService.getPosition(req.params.id);
    return response.success(res, position, 'Position fetched');
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const position = await positionService.createPosition(req.body, req.user.id);
    return response.created(res, position, 'Position created');
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const position = await positionService.updatePosition(req.params.id, req.body, req.user);
    return response.success(res, position, 'Position updated');
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const hard = req.query.hard === 'true';

    if (hard) {
      const allowed = ['SuperAdmin', 'SysAdmin'];
      const has = req.user.roles.some((r) => allowed.includes(r));
      if (!has) {
        return response.forbidden(res, 'Hard delete requires SuperAdmin or SysAdmin');
      }
    }

    const result = await positionService.deletePosition(req.params.id, req.user, {hard});
    return response.success(
      res,
      result,
      hard ? 'Position permanently deleted' : 'Position archived'
    );
  } catch (err) {
    return next(err);
  }
}

async function uploadDescription(req, res, next) {
  try {
    if (!req.file) {
      return response.badRequest(res, 'No file uploaded. Field name must be "file".');
    }

    const relativePath = path
      .join(process.env.UPLOAD_DIR || 'uploads/job_descriptions', req.file.filename)
      .split(path.sep)
      .join('/');

    const position = await positionService.attachJobDescription(
      req.params.id,
      relativePath,
      req.user
    );

    return response.success(res, position, 'Job description uploaded');
  } catch (err) {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupErr) {
        console.error('[position.controller] Cleanup failed:', cleanupErr.message);
      }
    }
    return next(err);
  }
}

async function downloadJD(req, res, next) {
  try {
    const position = await positionService.getPosition(req.params.id);
    if (!position.job_description) {
      return response.notFound(res, 'No JD uploaded for this position');
    }

    const filePath = path.resolve(position.job_description);
    if (!fs.existsSync(filePath)) {
      return response.notFound(res, 'File not found on server');
    }

    return res.sendFile(filePath);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  getOne,
  create,
  update,
  remove,
  uploadDescription,
  downloadJD
};
