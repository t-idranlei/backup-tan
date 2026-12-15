'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const mrfs = await queryInterface.sequelize.query(
      'SELECT id, mrf_number, site_id FROM mrfs ORDER BY mrf_number;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const applicants = await queryInterface.sequelize.query(
      'SELECT id FROM applicants ORDER BY applicant_number;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const distribution = {
      'MRF-2026-0001': { pooled: 10, initial: 8, final: 5, offer: 4, ready: 3 },
      'MRF-2026-0002': { pooled: 3,  initial: 3, final: 2, offer: 1, ready: 1 },
      'MRF-2026-0004': { pooled: 8,  initial: 6, final: 5, offer: 3, ready: 3 },
      'MRF-2026-0005': { pooled: 3,  initial: 2, final: 1, offer: 1, ready: 1 },
      'MRF-2026-0009': { pooled: 3,  initial: 3, final: 2, offer: 1, ready: 1 },
    };

    const applications = [];
    let applicantIdx = 0;

    for (const mrf of mrfs) {
      const dist = distribution[mrf.mrf_number];
      if (!dist) continue;

      const stages = [
        { stage: 'pooled', count: dist.pooled },
        { stage: 'initial_interview', count: dist.initial },
        { stage: 'final_interview', count: dist.final },
        { stage: 'job_offer', count: dist.offer },
        { stage: 'ready_to_endorse', count: dist.ready },
      ];

      for (const s of stages) {
        for (let j = 0; j < s.count; j++) {
          if (applicantIdx >= applicants.length) break;

          const countsTowardMrf = ['final_interview', 'job_offer', 'ready_to_endorse'].includes(s.stage);
          const stageEnteredAt = new Date(2026, 9, 1 + (applicantIdx % 30), 8 + (applicantIdx % 8), 0, 0);

          applications.push({
            id: Sequelize.literal('UUID()'),
            applicant_id: applicants[applicantIdx].id,
            mrf_id: mrf.id,
            site_id: mrf.site_id,
            stage: s.stage,
            stage_entered_at: stageEnteredAt,
            counts_toward_mrf: countsTowardMrf,
            outcome: 'active',
            released_at: null,
            release_reason: null,
            can_re_pool: false,
            created_at: now,
            updated_at: now,
          });

          applicantIdx++;
        }
      }
    }

    await queryInterface.bulkInsert('applications', applications);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('applications', null, {});
  },
};