const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');

/**
 * Retrieves a patient's profile by their user ID.
 */
async function getPatientProfileByUserId(userId) {
  const [rows] = await pool.execute(
    `
    SELECT
      u.id AS id,
      u.name,
      u.email,
      DATE_FORMAT(p.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      p.blood_group,
      p.allergies,
      p.updated_at
    FROM users u
    INNER JOIN patients p ON p.user_id = u.id
    WHERE u.id = ? AND u.role = 'PATIENT'
    `,
    [userId]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Patient profile not found.');
  }

  return rows[0];
}

/**
 * Updates the authenticated patient's health profile fields.
 */
async function updatePatientProfile(userId, updates) {
  const fields = [];
  const values = [];

  if (Object.prototype.hasOwnProperty.call(updates, 'date_of_birth')) {
    fields.push('date_of_birth = ?');
    values.push(updates.date_of_birth ? new Date(updates.date_of_birth).toISOString().slice(0, 10) : null);
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'blood_group')) {
    fields.push('blood_group = ?');
    values.push(updates.blood_group || null);
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'allergies')) {
    fields.push('allergies = ?');
    values.push(updates.allergies || null);
  }

  if (fields.length > 0) {
    values.push(userId);
    const [result] = await pool.execute(
      `UPDATE patients SET ${fields.join(', ')} WHERE user_id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      throw new ApiError(404, 'Patient profile not found.');
    }
  }

  return getPatientProfileByUserId(userId);
}

/**
 * Checks whether a doctor has an ACCEPTED or COMPLETED appointment with the given patient.
 */
async function hasDoctorPatientRelationship(doctorId, patientId) {
  const [rows] = await pool.execute(
    `
    SELECT id
    FROM appointments
    WHERE doctor_id = ?
      AND patient_id = ?
      AND status IN ('ACCEPTED', 'COMPLETED')
    LIMIT 1
    `,
    [doctorId, patientId]
  );

  return rows.length > 0;
}

/**
 * Allows a doctor to view a patient's profile ONLY if they have an ACCEPTED or COMPLETED appointment.
 */
async function getPatientProfileForDoctor(doctorId, patientId) {
  // Strict authorization check: prevent doctors from accessing unrelated patient records
  const isAuthorized = await hasDoctorPatientRelationship(doctorId, patientId);
  if (!isAuthorized) {
    throw new ApiError(
      403,
      'Forbidden: you can only view a patient profile if you have an ACCEPTED or COMPLETED appointment with them.'
    );
  }

  return getPatientProfileByUserId(patientId);
}

module.exports = {
  getPatientProfileByUserId,
  updatePatientProfile,
  hasDoctorPatientRelationship,
  getPatientProfileForDoctor,
};
