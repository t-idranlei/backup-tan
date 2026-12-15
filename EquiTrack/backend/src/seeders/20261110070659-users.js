'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    const hash = (pw) => bcrypt.hashSync(pw, 10);

    const [zapSite] = await queryInterface.sequelize.query(
      "SELECT id FROM sites WHERE code = 'ZAP' LIMIT 1;",
      { type: Sequelize.QueryTypes.SELECT }
    );

    await queryInterface.bulkInsert('users', [
      {
        id: Sequelize.literal('UUID()'),
        username: 'superadmin',
        email: 'superadmin@equitrack.local',
        password_hash: hash('admin123'),
        full_name: 'Super Admin',
        role: 'super_admin',
        site_id: null,
        is_active: true,
        must_change_password: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: Sequelize.literal('UUID()'),
        username: 'admin',
        email: 'admin@equitrack.local',
        password_hash: hash('Password123!'),
        full_name: 'Admin User',
        role: 'admin',
        site_id: zapSite.id,
        is_active: true,
        must_change_password: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: Sequelize.literal('UUID()'),
        username: 'recruiter',
        email: 'recruiter@equitrack.local',
        password_hash: hash('Password123!'),
        full_name: 'Recruiter User',
        role: 'recruiter',
        site_id: zapSite.id,
        is_active: true,
        must_change_password: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: Sequelize.literal('UUID()'),
        username: 'dtoretto',
        email: 'dtoretto@equitrack.local',
        password_hash: hash('Password123!'),
        full_name: 'Dominic Toretto',
        role: 'recruiter',
        site_id: zapSite.id,
        is_active: true,
        must_change_password: true,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', {
      username: {
        [Sequelize.Op.in]: ['superadmin', 'admin', 'recruiter', 'dtoretto'],
      },
    });
  },
};