'use strict';

// Card 25: AI interview summary. Only the summary is stored, never the pasted notes/transcript.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('interviews', 'ai_summary', {
      type: Sequelize.JSON,
      allowNull: true,
    });
    await queryInterface.addColumn('interviews', 'ai_summary_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('interviews', 'ai_summary_by', {
      type: Sequelize.UUID,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('interviews', 'ai_summary_by');
    await queryInterface.removeColumn('interviews', 'ai_summary_at');
    await queryInterface.removeColumn('interviews', 'ai_summary');
  },
};
