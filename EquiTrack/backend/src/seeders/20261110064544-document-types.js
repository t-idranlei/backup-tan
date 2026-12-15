'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert('document_types', [
      { id: Sequelize.literal('UUID()'), code: 'tor',              name: 'TOR (Transcript of Records)',          requires_valid_until: false, sort_order: 1,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'diploma',          name: 'Diploma',                              requires_valid_until: false, sort_order: 2,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'psa',              name: 'PSA Birth Certificate',                requires_valid_until: false, sort_order: 3,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'nbi',              name: 'NBI Clearance',                        requires_valid_until: true,  sort_order: 4,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'sss',              name: 'SSS',                                  requires_valid_until: false, sort_order: 5,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'philhealth',       name: 'PhilHealth',                           requires_valid_until: false, sort_order: 6,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'pagibig',          name: 'Pag-IBIG',                             requires_valid_until: false, sort_order: 7,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'tin',              name: 'TIN',                                  requires_valid_until: false, sort_order: 8,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'cedula',           name: 'Cedula (Community Tax Certificate)',    requires_valid_until: true,  sort_order: 9,  is_active: true, created_at: now, updated_at: now },
      { id: Sequelize.literal('UUID()'), code: 'police_clearance', name: 'Police Clearance',                     requires_valid_until: true,  sort_order: 10, is_active: true, created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('document_types', null, {});
  },
};