const db = require('../models');
const response = require('../utils/response');

async function list(req, res, next) {
  try {
    const sites = await db.Site.findAll({
      where: { is_active: true },
      order: [['name', 'ASC']], // Alphabetical para malinis tignan
      attributes: ['id', 'code', 'name', 'address'],
    });
    return response.success(res, sites, 'Sites fetched');
  } catch (err) {
    return next(err);
  }
}

module.exports = { list };