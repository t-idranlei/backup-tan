const jdService = require('../services/jd.service');
const response = require('../utils/response');

async function list(req, res, next) {
  try {
    // M6 Fix: Read department_id from req.query
    const { jdStatus, department_id, limit, offset } = req.query;

    const result = await jdService.listJds({
      jdStatus,
      department_id, // Pass department_id
      limit,
      offset,
    });
    return response.success(res, result, 'JDs fetched');
  } catch (err) {
    return next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const jd = await jdService.getJd(req.params.id);
    return response.success(res, jd, 'JD fetched');
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const jd = await jdService.createJd(
      req.body,
      req.user.id,
      req.user.position,
      req.user.department_id
    );
    return response.created(res, jd, 'JD created');
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    // N1 Fix: Pass req.user, not req.user.id and req.user.position
    const jd = await jdService.updateJd(req.params.id, req.body, req.user);
    return response.success(res, jd, 'JD updated');
  } catch (err) {
    return next(err);
  }
}

// async function submit(req, res, next) {
//   try {
//     // const jd = await jdService.submitJd(req.params.id, req.user.id);
//     return response.success(res, jd, 'JD submitted for approval');
//   } catch (err) {
//     return next(err);
//   }
// }

// async function decide(req, res, next) {
//   try {
//     // const jd = await jdService.decideJd(req.params.id, req.user, req.body);
//     return response.success(res, jd, `JD ${req.body.decision}`);
//   } catch (err) {
//     return next(err);
//   }
// }

async function approve(req, res, next) {
  try {
    const jd = await jdService.approveJd(req.params.id, req.user);
    return response.success(res, jd, 'JD approved');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  getOne,
  create,
  update,
  //submit,
  //decide,
  approve,
};
