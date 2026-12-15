'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const applications = await queryInterface.sequelize.query(
      'SELECT id, stage FROM applications ORDER BY created_at;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const documentTypes = await queryInterface.sequelize.query(
      'SELECT id, code FROM document_types ORDER BY sort_order;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Distribution per stage: { missing, received, verified }
    const stageDistribution = {
      pooled:            { missing: 10, received: 0, verified: 0 },
      initial_interview: { missing: 8,  received: 2, verified: 0 },
      final_interview:   { missing: 5,  received: 3, verified: 2 },
      job_offer:         { missing: 2,  received: 4, verified: 4 },
      ready_to_endorse:  { missing: 0,  received: 2, verified: 8 },
    };

    const documents = [];

    for (const app of applications) {
      const dist = stageDistribution[app.stage] || stageDistribution.pooled;

      // Build status list
      const statuses = [
        ...Array(dist.verified).fill('verified'),
        ...Array(dist.received).fill('received'),
        ...Array(dist.missing).fill('missing'),
      ];

      for (let i = 0; i < documentTypes.length; i++) {
        const docType = documentTypes[i];
        const status = statuses[i] || 'missing';

        const isReceivedOrVerified = status === 'received' || status === 'verified';
        const validUntil = docType.code === 'nbi' || docType.code === 'police_clearance' || docType.code === 'cedula'
          ? '2027-06-30'
          : null;

        documents.push({
          id: Sequelize.literal('UUID()'),
          application_id: app.id,
          document_type_id: docType.id,
          id_number: isReceivedOrVerified ? `DOC-${app.id.slice(0, 8)}-${docType.code.toUpperCase()}` : null,
          valid_until: isReceivedOrVerified ? validUntil : null,
          file_path: isReceivedOrVerified ? `uploads/${app.id}/${docType.code}.pdf` : null,
          original_seen: status === 'verified',
          status: status,
          verified_by: status === 'verified' ? null : null, // user id later
          verified_at: status === 'verified' ? new Date(2026, 9, 20, 10, 0, 0) : null,
          last_followup_at: status === 'missing' ? new Date(2026, 9, 18, 9, 0, 0) : null,
          rejection_reason: null,
          created_at: now,
          updated_at: now,
        });
      }
    }

    await queryInterface.bulkInsert('documents_201', documents);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('documents_201', null, {});
  },
};