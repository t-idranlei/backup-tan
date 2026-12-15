'use strict';

const { POSITIONS } = require('../utils/constants');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const enumValues = POSITIONS.map((p) => `'${p}'`).join(',');
    await queryInterface.sequelize.query(
      `ALTER TABLE users MODIFY COLUMN position ENUM(${enumValues}) NOT NULL;`
    );
  },

  async down(queryInterface) {
    const oldValues = [
      'Department Head',
      'Recruitment Staff',
      'Recruitment Head',
      'SysAd',
    ]
      .map((p) => `'${p}'`)
      .join(',');
    await queryInterface.sequelize.query(
      `ALTER TABLE users MODIFY COLUMN position ENUM(${oldValues}) NOT NULL;`
    );
  },
};