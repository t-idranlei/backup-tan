const { Op } = require('sequelize');
const { SiteViewMapping, Department } = require('../models');

const getVisibleSites = async (admin) => {
    if (!admin) return [];
    if (admin.role === 'super_admin') return null;

    const mappings = await SiteViewMapping.findAll({
        where: { admin_site: admin.site },
        attributes: ['visible_site']
    });

    return mappings.map(m => m.visible_site);
};

const getVisibleDepartmentIds = async (admin) => {
    const sites = await getVisibleSites(admin);
    if (sites === null) return null;

    if (sites.length === 0) return [];

    const departments = await Department.findAll({
        where: { name: { [Op.in]: sites } },
        attributes: ['id']
    });

    return departments.map(d => d.id);
};

const buildSiteWhere = async (admin) => {
    const departmentIds = await getVisibleDepartmentIds(admin);

    if (departmentIds === null) return {};        
    if (departmentIds.length === 0) {
        return { department_id: null };            
    }

    return { department_id: { [Op.in]: departmentIds } };
};

module.exports = {
    getVisibleSites,
    getVisibleDepartmentIds,
    buildSiteWhere
};