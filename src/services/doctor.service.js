const { pool } = require('../config/db');

/**
 * Searches doctors by optional partial, case-insensitive specialization match.
 */
async function searchDoctors(specialization) {
  let query = `
    SELECT
      u.id AS id,
      u.name,
      u.email,
      d.specialization,
      u.created_at
    FROM doctors d
    INNER JOIN users u ON d.user_id = u.id
  `;
  const params = [];

  if (specialization && specialization.trim() !== '') {
    query += ' WHERE LOWER(d.specialization) LIKE ?';
    params.push(`%${specialization.trim().toLowerCase()}%`);
  }

  query += ' ORDER BY u.name ASC';

  const [rows] = await pool.execute(query, params);
  return rows;
}

module.exports = {
  searchDoctors,
};
