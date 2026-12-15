const { Op } = require('sequelize');
const { Department } = require('../models');
const { getVisibleSites } = require('./siteScope');

const resolveSiteFilter = async (admin, requestedSite) => {
    // Super admin → no restrictions
    if (admin?.role === 'super_admin') {
        if (!requestedSite || requestedSite === 'all') {
            return { allowed: true, siteWhere: {} };
        }
        const dept = await Department.findOne({
            where: { name: requestedSite },
            attributes: ['id'],
        });
        if (!dept) return { allowed: false };
        return { allowed: true, siteWhere: { department_id: dept.id } };
    }

    const sites = await getVisibleSites(admin);
    if (sites === null) return { allowed: true, siteWhere: {} };
    if (sites.length === 0) return { allowed: false };


    const visibleDepts = await Department.findAll({
        where: { name: { [Op.in]: sites } },
        attributes: ['id', 'name'],
    });


    if (!requestedSite || requestedSite === 'all') {
        const deptIds = visibleDepts.map(d => d.id);
        return { allowed: true, siteWhere: { department_id: { [Op.in]: deptIds } } };
    }

    const target = visibleDepts.find(d => d.name === requestedSite);
    if (!target) return { allowed: false };

    return { allowed: true, siteWhere: { department_id: target.id } };
};

module.exports = { resolveSiteFilter };