'use strict';
const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface) {
    // Kunin ang ID ng DIO department
    const [depts] = await queryInterface.sequelize.query(
      "SELECT id FROM departments WHERE code = 'DIO' LIMIT 1;"
    );
    if (depts.length === 0)
      throw new Error('Department DIO not found. Run seed-departments first.');
    const dioId = depts[0].id;

    if (!process.env.SEED_SYSAD_PASSWORD) {
      throw new Error('SEED_SYSAD_PASSWORD is missing from .env. Seed aborted.');
    }
    const hashedPassword = await bcrypt.hash(process.env.SEED_SYSAD_PASSWORD, 10);

    await queryInterface.bulkInsert('users', [
      {
        eid: '000001',
        name: 'System Administrator',
        email: 'equiserve.dio@equicomservices.com',
        username: 'admin',
        password: hashedPassword,
        department_id: dioId,
        position: 'SysAd',
        roles: JSON.stringify(['SysAdmin']),
        must_change_password: false,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { username: 'admin' });
  },
};
