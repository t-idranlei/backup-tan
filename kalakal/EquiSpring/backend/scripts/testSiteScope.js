require('dotenv').config();
const { sequelize, Admin } = require('../src/models');
const { getVisibleSites, getVisibleDepartmentIds } = require('../src/utils/siteScope');

(async () => {
    try {
        await sequelize.authenticate();

        const testCases = ['admin', 'hyuson', 'smapula', 'rmaya', 'rotico', 'mtiotangco', 'rmacaranas'];

        for (const username of testCases) {
            const admin = await Admin.findOne({ where: { username } });
            if (!admin) {
                console.log(`❓ ${username}: not found`);
                continue;
            }

            const sites = await getVisibleSites(admin);
            const deptIds = await getVisibleDepartmentIds(admin);

            const sitesDisplay = sites === null ? 'ALL' : sites.join(', ');
            const deptDisplay = deptIds === null ? 'ALL' : JSON.stringify(deptIds);

            console.log(
                `${username.padEnd(12)} (${admin.role.padEnd(11)}, site=${(admin.site || 'null').padEnd(8)}) → sites: ${sitesDisplay.padEnd(18)} depts: ${deptDisplay}`
            );
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
})();