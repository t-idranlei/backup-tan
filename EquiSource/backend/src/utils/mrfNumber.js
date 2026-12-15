const db = require('../models');

async function generateMrfNumber() {
  const year = new Date().getFullYear();
  const prefix = `MRF-${year}-`;

  // M18 Fix: Sort numerically
  const [results] = await db.sequelize.query(
    `SELECT mrf_number FROM mrfs WHERE mrf_number LIKE '${prefix}%' 
     ORDER BY CAST(SUBSTRING_INDEX(mrf_number, '-', -1) AS UNSIGNED) DESC LIMIT 1`
  );
  const last = results[0];

  let nextSeq = 1;
  if (last && last.mrf_number) {
    const parts = last.mrf_number.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

module.exports = { generateMrfNumber };
