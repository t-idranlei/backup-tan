'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const applications = await queryInterface.sequelize.query(
      'SELECT id, stage FROM applications ORDER BY created_at;',
      { type: Sequelize.QueryTypes.SELECT }
    );

    const interviews = [];
    const interviewers = {
      initial: ['Recruiter User', 'Dominic Toretto'],
      final: ['Operations Manager', 'Operations Supervisor'],
    };

    for (const app of applications) {
      // Initial interview: for stages initial_interview, final_interview, job_offer, ready_to_endorse
      if (['initial_interview', 'final_interview', 'job_offer', 'ready_to_endorse'].includes(app.stage)) {
        const result = ['final_interview', 'job_offer', 'ready_to_endorse'].includes(app.stage) ? 'passed' : 'pending';
        const scheduledAt = new Date(2026, 9, 5 + (interviews.length % 20), 9 + (interviews.length % 8), 0, 0);
        const decidedAt = result === 'passed' ? new Date(2026, 9, 6 + (interviews.length % 20), 10, 0, 0) : null;

        interviews.push({
          id: Sequelize.literal('UUID()'),
          application_id: app.id,
          type: 'initial',
          scheduled_at: scheduledAt,
          interviewer: interviewers.initial[interviews.length % interviewers.initial.length],
          result: result,
          notes: result === 'passed' ? 'Good communication skills, culture fit.' : 'Scheduled, awaiting result.',
          decided_by: null,
          decided_at: decidedAt,
          created_at: now,
          updated_at: now,
        });
      }

      // Final interview: for stages final_interview, job_offer, ready_to_endorse
      if (['final_interview', 'job_offer', 'ready_to_endorse'].includes(app.stage)) {
        const result = ['job_offer', 'ready_to_endorse'].includes(app.stage) ? 'passed' : 'pending';
        const scheduledAt = new Date(2026, 9, 10 + (interviews.length % 15), 13 + (interviews.length % 5), 0, 0);
        const decidedAt = result === 'passed' ? new Date(2026, 9, 11 + (interviews.length % 15), 14, 0, 0) : null;

        interviews.push({
          id: Sequelize.literal('UUID()'),
          application_id: app.id,
          type: 'final',
          scheduled_at: scheduledAt,
          interviewer: interviewers.final[interviews.length % interviewers.final.length],
          result: result,
          notes: result === 'passed' ? 'Strong technical skills, recommended for hire.' : 'Scheduled, awaiting result.',
          decided_by: null,
          decided_at: decidedAt,
          created_at: now,
          updated_at: now,
        });
      }
    }

    await queryInterface.bulkInsert('interviews', interviews);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('interviews', null, {});
  },
};