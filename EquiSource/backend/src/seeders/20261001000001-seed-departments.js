'use strict';

const DEPARTMENTS = [
  { code: 'ADMIN', name: 'Administrative', ad_name: 'Administrative', in_use: true },
  { code: 'DIO', name: 'Digital Innovation and Optimization', ad_name: 'Digital Innovation and Optimization', in_use: true },
  { code: 'EXEC', name: 'Executive', ad_name: 'Executive', in_use: true },
  { code: 'FIN', name: 'Finance', ad_name: 'Finance', in_use: true },
  { code: 'HR', name: 'Human Resources', ad_name: 'Human Resources', in_use: true },
  { code: 'IMS', name: 'Integrated Management System', ad_name: 'IMS', in_use: true },
  { code: 'IT', name: 'Information Technology', ad_name: 'IT Department', in_use: true },
  { code: 'OPS', name: 'Operations', ad_name: 'Operations', in_use: true },
  { code: 'REC', name: 'Recruitment', ad_name: 'Recruitment', in_use: true },
  { code: 'SBD', name: 'Sales and Business Development', ad_name: 'Sales and Business Development', in_use: true },
  { code: 'TRN', name: 'Training', ad_name: 'Training', in_use: true },
  { code: 'WFM', name: 'Workforce Management', ad_name: 'WFM', in_use: true },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert(
      'departments',
      DEPARTMENTS.map((d) => ({ ...d, created_at: now, updated_at: now }))
    );
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('departments', null, {});
  },
};