'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // Get batch per MRF
    const batches = await queryInterface.sequelize.query(
      'SELECT id, mrf_id FROM batch_endorsements;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Get ready_to_endorse applications
    const applications = await queryInterface.sequelize.query(
      "SELECT id, mrf_id FROM applications WHERE stage = 'ready_to_endorse';",
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Map: mrf_id -> batch_id
    const batchByMrf = Object.fromEntries(batches.map((b) => [b.mrf_id, b.id]));

    const entries = [];

    for (const app of applications) {
      const batchId = batchByMrf[app.mrf_id];
      if (!batchId) continue;

      entries.push({
        id: Sequelize.literal('UUID()'),
        batch_id: batchId,
        application_id: app.id,
        outcome: 'pending',
        outcome_at: null,
        created_at: now,
        updated_at: now,
      });
    }

    await queryInterface.bulkInsert('batch_endorsement_applicants', entries);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('batch_endorsement_applicants', null, {});
  },
};