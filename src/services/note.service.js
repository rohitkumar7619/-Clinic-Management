const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');

/**
 * Fetches an appointment's ownership and status metadata.
 */
async function getAppointmentOwnership(appointmentId) {
  const [rows] = await pool.execute(
    'SELECT id, patient_id, doctor_id, status FROM appointments WHERE id = ?',
    [appointmentId]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Appointment not found.');
  }

  return rows[0];
}

/**
 * Adds a doctor note to an ACCEPTED or COMPLETED appointment.
 * Only the assigned doctor is authorized.
 */
async function addDoctorNote(appointmentId, doctorId, noteText) {
  const appointment = await getAppointmentOwnership(appointmentId);

  // Strict authorization: only the assigned doctor can add notes
  if (appointment.doctor_id !== doctorId) {
    throw new ApiError(403, 'Forbidden: only the assigned doctor can add notes to this appointment.');
  }

  if (appointment.status !== 'ACCEPTED' && appointment.status !== 'COMPLETED') {
    throw new ApiError(
      400,
      `Cannot add doctor notes when appointment status is ${appointment.status}. Appointment must be ACCEPTED or COMPLETED.`
    );
  }

  const [result] = await pool.execute(
    'INSERT INTO doctor_notes (appointment_id, doctor_id, note) VALUES (?, ?, ?)',
    [appointmentId, doctorId, noteText]
  );

  const [rows] = await pool.execute(
    `
    SELECT
      dn.id,
      dn.appointment_id,
      dn.doctor_id,
      u.name AS doctor_name,
      dn.note,
      dn.created_at,
      dn.updated_at
    FROM doctor_notes dn
    INNER JOIN users u ON dn.doctor_id = u.id
    WHERE dn.id = ?
    `,
    [result.insertId]
  );

  return rows[0];
}

/**
 * Lists all doctor notes for an appointment.
 * Only the owning patient or the assigned doctor may read them.
 */
async function getNotesForAppointment(appointmentId, user) {
  const appointment = await getAppointmentOwnership(appointmentId);

  const isOwningPatient = user.role === 'PATIENT' && appointment.patient_id === user.id;
  const isAssignedDoctor = user.role === 'DOCTOR' && appointment.doctor_id === user.id;

  if (!isOwningPatient && !isAssignedDoctor) {
    throw new ApiError(
      403,
      'Forbidden: only the owning patient or assigned doctor can view notes for this appointment.'
    );
  }

  const [rows] = await pool.execute(
    `
    SELECT
      dn.id,
      dn.appointment_id,
      dn.doctor_id,
      u.name AS doctor_name,
      dn.note,
      dn.created_at,
      dn.updated_at
    FROM doctor_notes dn
    INNER JOIN users u ON dn.doctor_id = u.id
    WHERE dn.appointment_id = ?
    ORDER BY dn.created_at ASC
    `,
    [appointmentId]
  );

  return rows;
}

module.exports = {
  addDoctorNote,
  getNotesForAppointment,
};
