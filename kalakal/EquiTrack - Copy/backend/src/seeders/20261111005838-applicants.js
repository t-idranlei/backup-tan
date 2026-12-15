'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // Compact Filipino names — 15 first, 15 last, generate combinations
    const firstNames = ['Juan','Maria','Jose','Ana','Pedro','Rosa','Miguel','Sofia','Carlos','Elena','Rafael','Isabel','Antonio','Carmen','Luis'];
    const lastNames = ['Dela Cruz','Santos','Reyes','Garcia','Mendoza','Torres','Flores','Ramos','Bautista','Villanueva','Aquino','Gonzales','Perez','Castillo','Rivera'];
    const cities = ['Manila','Quezon City','Makati','Cebu City','Davao', 'Bulacan', 'Pasig', 'Rizal', 'Cavite', 'Legazpi', 'Taguig'];
    const sources = ['walk_in','jobstreet', 'indeed', 'linkedin','facebook_jobs','employee_referral','re_pooled'];

    const applicants = [];
    for (let i = 0; i < 83; i++) {
      const first = firstNames[i % firstNames.length];
      const last = lastNames[(i * 7) % lastNames.length];
      const seq = String(i + 1).padStart(4, '0');
      const mobile = '09' + String(100000000 + i * 1234567).slice(0, 9);
      const email = `${first.toLowerCase()}.${last.toLowerCase().replace(/\s+/g, '')}${i + 1}@example.com`;

      applicants.push({
        id: Sequelize.literal('UUID()'),
        applicant_number: `APP-2026-${seq}`,
        first_name: first,
        middle_name: null,
        last_name: last,
        mobile: mobile,
        email: email,
        city: cities[i % cities.length],
        source: sources[i % sources.length],
        on_file_since: new Date(2026, 9, 1 + (i % 30)).toISOString().slice(0, 10),
        created_at: now,
        updated_at: now,
      });
    }

    await queryInterface.bulkInsert('applicants', applicants);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('applicants', null, {});
  },
};