'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      `ALTER TABLE users MODIFY COLUMN position ENUM('Supervisor', 'Assistant Manager', 'Manager', 'Recruitment Staff', 'Recruitment Head', 'HR Recruitment', 'SysAd') NOT NULL;`
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      `ALTER TABLE users MODIFY COLUMN position ENUM('Supervisor', 'Manager', 'Recruitment Staff', 'Recruitment Head', 'HR Recruitment', 'SysAd') NOT NULL;`
    );
  },
};