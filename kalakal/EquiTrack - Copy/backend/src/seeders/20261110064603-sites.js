'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert('sites', [
      { id: Sequelize.literal('UUID()'), name: 'Binondo', code: 'BND', is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), name: 'Cebu',    code: 'CEB', is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), name: 'Zapote',  code: 'ZAP', is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), name: 'Legazpi', code: 'LGP', is_active: true, created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('sites', null, {});
  },
};