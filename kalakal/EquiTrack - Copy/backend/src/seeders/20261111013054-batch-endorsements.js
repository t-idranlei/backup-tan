'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // Get MRFs with ready_to_endorse applications
    const mrfs = await queryInterface.sequelize.query(
      `SELECT m.id, m.mrf_number, m.hiring_track,
              (SELECT id FROM users WHERE username = 'recruiter' LIMIT 1) AS endorsed_by
       FROM mrfs m
       WHERE EXISTS (SELECT 1 FROM applications a WHERE a.mrf_id = m.id AND a.stage = 'ready_to_endorse')
       ORDER BY m.mrf_number;`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    const batches = [];

    for (const mrf of mrfs) {
      batches.push({
        id: Sequelize.literal('UUID()'),
        mrf_id: mrf.id,
        endorsed_by: mrf.endorsed_by,
        endorsed_at: new Date(2026, 9, 25, 10, 0, 0),
        batch_start: null, // set by training supervisor later
        batch_end: null,
        trainer: null,
        notes: mrf.hiring_track === 'With training'
          ? 'Batch endorsement for training.'
          : 'Direct to department endorsement.',
        created_at: now,
        updated_at: now,
      });
    }

    await queryInterface.bulkInsert('batch_endorsements', batches);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('batch_endorsements', null, {});
  },
};