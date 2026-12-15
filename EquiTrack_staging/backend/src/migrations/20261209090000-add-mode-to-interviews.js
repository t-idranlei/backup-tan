'use strict';

// Interviews can be onsite (at the MRF's site) or online (Google Meet).
// Existing interviews become 'onsite', which is how they were held until now.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('interviews', 'mode', {
      type: Sequelize.ENUM('onsite', 'online'),
      allowNull: false,
      defaultValue: 'onsite',
      after: 'interviewer',
    });
    await queryInterface.addColumn('interviews', 'meeting_link', {
      type: Sequelize.STRING(500),
      allowNull: true,
      after: 'mode',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('interviews', 'meeting_link');
    await queryInterface.removeColumn('interviews', 'mode');
  },
};
