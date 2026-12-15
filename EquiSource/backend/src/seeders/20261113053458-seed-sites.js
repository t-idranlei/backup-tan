'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('sites', [
      {
        code: 'ZAP',
        name: 'Zapote',
        address: 'Equicom Center 3308 Zapote St. Sta. Cruz, Makati City, Metro Manila, Philippines',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        code: 'BND',
        name: 'Binondo',
        address:
          'Equitable Bank Building, 262 Juan Luna Street, Binondo, Manila, Metro Manila, Philippines',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        code: 'LGP',
        name: 'Legazpi',
        address:
          '2F, Gregorian Mall, Rizal St, Old Albay District, Legazpi City, Albay, Philippines',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        code: 'CEB',
        name: 'Cebu',
        address:
          'Unit 804, Apple One, Equicom Tower Mindanao Avenue corner Biliran St., Cebu Business Park, Cebu City, Cebu, Philippines',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('sites', null, {});
  },
};
