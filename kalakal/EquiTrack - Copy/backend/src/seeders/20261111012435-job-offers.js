'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const applications = await queryInterface.sequelize.query(
      "SELECT id, stage FROM applications WHERE stage IN ('job_offer', 'ready_to_endorse') ORDER BY created_at;",
      { type: Sequelize.QueryTypes.SELECT }
    );

    const offers = [];
    let offerIdx = 0;

    for (const app of applications) {
      const sentAt = new Date(2026, 9, 15 + (offerIdx % 10), 10, 0, 0);
      const isAccepted = app.stage === 'ready_to_endorse';
      const acceptedAt = isAccepted ? new Date(2026, 9, 16 + (offerIdx % 10), 14, 0, 0) : null;

      offers.push({
        id: Sequelize.literal('UUID()'),
        application_id: app.id,
        basic_pay: 18000.00,
        rice_allowance: 2000.00,
        transport_allowance: 1500.00,
        contract_type: 'probationary',
        contract_duration_months: 6,
        sent_at: sentAt,
        accepted_at: acceptedAt,
        declined_at: null,
        created_at: now,
        updated_at: now,
      });

      offerIdx++;
    }

    await queryInterface.bulkInsert('job_offers', offers);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('job_offers', null, {});
  },
};