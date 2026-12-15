'use strict';

const bcrypt = require('bcrypt');
const { generateUsername } = require('../utils/username');
const { deriveRoles } = require('../utils/constants');

const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD;

const USERS = [
  {
    eid: '100002',
    name: 'Hughie Campbell',
    email: 'hughie.campbell@equicomservices.com',
    departmentCode: 'IT',
    position: 'Manager',
  },
  {
    eid: '100003',
    name: 'Rhobb Guinto',
    email: 'rhobb.guinto@equicomservices.com',
    departmentCode: 'OPS',
    position: 'Manager',
  },
  {
    eid: '100004',
    name: 'Maria Santos',
    email: 'maria.santos@equicomservices.com',
    departmentCode: 'HR',
    position: 'Manager',
  },
  {
    eid: '100005',
    name: 'Juan Dela Cruz',
    email: 'juan.delacruz@equicomservices.com',
    departmentCode: 'FIN',
    position: 'Manager',
  },
  {
    eid: '100006',
    name: 'Ana Reyes',
    email: 'ana.reyes@equicomservices.com',
    departmentCode: 'SBD',
    position: 'Manager',
  },
  {
    eid: '100007',
    name: 'Paolo Garcia',
    email: 'paolo.garcia@equicomservices.com',
    departmentCode: 'WFM',
    position: 'Manager',
  },
  {
    eid: '100008',
    name: 'Bea Torres',
    email: 'bea.torres@equicomservices.com',
    departmentCode: 'DIO',
    position: 'Manager',
  },
  {
    eid: '100009',
    name: 'Carlo Mendoza',
    email: 'carlo.mendoza@equicomservices.com',
    departmentCode: 'ADMIN',
    position: 'Manager',
  },
  {
    eid: '100010',
    name: 'Diane Lim',
    email: 'diane.lim@equicomservices.com',
    departmentCode: 'EXEC',
    position: 'Manager',
  },
  {
    eid: '100011',
    name: 'Kevin Tan',
    email: 'kevin.tan@equicomservices.com',
    departmentCode: 'TRN',
    position: 'Manager',
  },
  {
    eid: '100012',
    name: 'Sarah Aquino',
    email: 'sarah.aquino@equicomservices.com',
    departmentCode: 'REC',
    position: 'Recruitment Head',
  },
  {
    eid: '100013',
    name: 'Mark Villanueva',
    email: 'mark.villanueva@equicomservices.com',
    departmentCode: 'REC',
    position: 'Recruitment Staff',
  },
  {
    eid: '100014',
    name: 'Jenny Cruz',
    email: 'jenny.cruz@equicomservices.com',
    departmentCode: 'HR',
    position: 'HR Recruitment',
  },
  {
    eid: '100015',
    name: 'Alex Bautista',
    email: 'alex.bautista@equicomservices.com',
    departmentCode: 'OPS',
    position: 'Assistant Manager',
  },
  {
    eid: '100016',
    name: 'Chris Fernandez',
    email: 'chris.fernandez@equicomservices.com',
    departmentCode: 'IT',
    position: 'Supervisor',
  },
  {
    eid: '100017',
    name: 'Hero Baceles',
    email: 'hero.baceles@equicomservices.com',
    departmentCode: 'DIO',
    position: 'Senior Manager',
  },
  {
    eid: '100018',
    name: 'Niall Reyes',
    email: 'niall.reyes@equicomservices.com',
    departmentCode: 'IT',
    position: 'Manager',
  },
];

module.exports = {
  async up(queryInterface) {
    if (!DEFAULT_PASSWORD) {
      throw new Error('SEED_DEFAULT_PASSWORD is missing from .env. Seed aborted.');
    }

    const [depts] = await queryInterface.sequelize.query('SELECT id, code FROM departments;');
    const deptMap = {};
    depts.forEach((d) => {
      deptMap[d.code] = d.id;
    });

    const [existingRows] = await queryInterface.sequelize.query(
      'SELECT username, email, eid FROM users;'
    );
    const takenUsernames = new Set(existingRows.map((r) => r.username));
    const takenEmails = new Set(existingRows.map((r) => r.email));
    const takenEids = new Set(existingRows.map((r) => r.eid));

    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    const now = new Date();

    const rows = [];
    const failed = [];

    for (const u of USERS) {
      if (!deptMap[u.departmentCode]) {
        failed.push({ ...u, reason: `Unknown department code: ${u.departmentCode}` });
        continue;
      }
      if (takenEids.has(u.eid)) continue;
      if (takenEmails.has(u.email)) continue;

      const username = generateUsername(u.name);
      if (!username || takenUsernames.has(username)) continue;

      takenUsernames.add(username);
      takenEmails.add(u.email);
      takenEids.add(u.eid);

      rows.push({
        eid: u.eid,
        name: u.name,
        email: u.email,
        username,
        password: hashedPassword,
        department_id: deptMap[u.departmentCode],
        position: u.position,
        roles: JSON.stringify(deriveRoles(u.position)),
        must_change_password: true,
        is_active: true,
        created_at: now,
        updated_at: now,
      });
    }

    if (rows.length > 0) {
      await queryInterface.bulkInsert('users', rows);
      console.log(`[seed-users-master] Inserted ${rows.length} users.`);
    }
  },

  async down(queryInterface) {
    const emails = USERS.map((u) => u.email);
    await queryInterface.bulkDelete('users', { email: emails });
  },
};
