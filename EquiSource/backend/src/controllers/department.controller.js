const db = require('../models');
const response = require('../utils/response');

async function list(req, res, next) {
  try {
    const departments = await db.Department.findAll({
      where: { in_use: true },
      order: [['name', 'ASC']],
      include: [{
        model: db.User,
        as: 'head',
        attributes: ['id', 'name', 'email', 'position']
      }]
    });
    
    // Deduplicate by name
    const uniqueDepts = Array.from(new Map(departments.map(d => [d.name, d])).values());
    
    return response.success(res, uniqueDepts, 'Departments fetched');
  } catch (err) {
    return next(err);
  }
}
module.exports = { list };