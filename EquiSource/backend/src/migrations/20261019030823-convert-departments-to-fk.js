'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add integer columns
    await queryInterface.addColumn('users', 'department_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'departments', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.addColumn('positions', 'department_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'departments', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    // 2. Map old string values to new Department IDs via SQL
    // Ginagamit natin yung `code` para sure kahit iba na yung Name.
    const mapStringToCode = {
      'Operations': 'OPS',
      'WFM': 'WFM',
      'DIO': 'DIO',
      'IT': 'IT',
      'Finance': 'FIN',
      'Sales&BD': 'SBD',
      'HR': 'HR',
      'CompenBen': 'ADMIN', // Fallback kung meron man
      'Admin': 'ADMIN',
      'Recruitment': 'REC',
      'IMS': 'EXEC', // Fallback kung meron man
    };

    for (const [oldString, newCode] of Object.entries(mapStringToCode)) {
      await queryInterface.sequelize.query(`
        UPDATE users u
        JOIN departments d ON d.code = '${newCode}'
        SET u.department_id = d.id
        WHERE u.department = '${oldString}';
      `);

      await queryInterface.sequelize.query(`
        UPDATE positions p
        JOIN departments d ON d.code = '${newCode}'
        SET p.department_id = d.id
        WHERE p.department = '${oldString}';
      `);
    }

    // 3. Make non-nullable (kung sure ka na walang null)
    await queryInterface.changeColumn('users', 'department_id', { type: Sequelize.INTEGER, allowNull: false });
    await queryInterface.changeColumn('positions', 'department_id', { type: Sequelize.INTEGER, allowNull: false });

    // 4. Remove old string columns
    await queryInterface.removeColumn('users', 'department');
    await queryInterface.removeColumn('positions', 'department');
  },

  async down(queryInterface, Sequelize) {
    // Rollback
    await queryInterface.addColumn('users', 'department', { type: Sequelize.STRING });
    await queryInterface.addColumn('positions', 'department', { type: Sequelize.STRING });
    
    // Note: Rolling back means restoring the OLD strings, pero since iba na names, 
    // we just map back based on codes.
    await queryInterface.sequelize.query(`
      UPDATE users u JOIN departments d ON u.department_id = d.id SET u.department = d.code;
    `);
    await queryInterface.sequelize.query(`
      UPDATE positions p JOIN departments d ON p.department_id = d.id SET p.department = d.code;
    `);

    await queryInterface.removeColumn('users', 'department_id');
    await queryInterface.removeColumn('positions', 'department_id');
  },
};