const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const emailService = require('./email.service');

const ALLOWED_TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
};

/**
 * Formats an ISO/Date value into MySQL DATETIME string (YYYY-MM-DD HH:MM:SS).
 */
function toMySQLDateTime(dateInput) {
  return new Date(dateInput).toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Fetches a single appointment with joined patient and doctor details.
 */
async function getAppointmentDetailsById(appointmentId) {
  const [rows] = await pool.execute(
    `
    SELECT
      a.id,
      a.patient_id,
      p_user.name AS patient_name,
      p_user.email AS patient_email,
      a.doctor_id,
      d_user.name AS doctor_name,
      d_user.email AS doctor_email,
      d.specialization AS doctor_specialization,
      a.appointment_date,
      a.reason,
      a.status,
      a.created_at,
      a.updated_at
    FROM appointments a
    INNER JOIN users p_user ON a.patient_id = p_user.id
    INNER JOIN users d_user ON a.doctor_id = d_user.id
    INNER JOIN doctors d ON d.user_id = d_user.id
    WHERE a.id = ?
    `,
    [appointmentId]
  );

  return rows[0] || null;
}

/**
 * Creates a new appointment request for a patient and notifies the doctor asynchronously.
 */
async function createAppointment(patientId, { doctor_id: doctorId, appointment_date: appointmentDate, reason }) {
  const [doctorRows] = await pool.execute(
    'SELECT id, name, email FROM users WHERE id = ? AND role = "DOCTOR"',
    [doctorId]
  );
  if (doctorRows.length === 0) {
    throw new ApiError(404, 'Doctor not found.');
  }

  const mysqlDate = toMySQLDateTime(appointmentDate);

  const [result] = await pool.execute(
    `
    INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason, status)
    VALUES (?, ?, ?, ?, 'REQUESTED')
    `,
    [patientId, doctorId, mysqlDate, reason]
  );

  const appointment = await getAppointmentDetailsById(result.insertId);

  // Non-blocking email notification to the doctor
  emailService.sendNewAppointmentNotification({
    doctorEmail: appointment.doctor_email,
    doctorName: appointment.doctor_name,
    patientName: appointment.patient_name,
    appointmentDate: appointment.appointment_date,
    reason: appointment.reason,
  });

  return appointment;
}

/**
 * Lists appointments belonging to the authenticated patient or assigned to the authenticated doctor.
 */
async function listAppointmentsForUser(userId, role) {
  const filterColumn = role === 'DOCTOR' ? 'a.doctor_id' : 'a.patient_id';

  const [rows] = await pool.execute(
    `
    SELECT
      a.id,
      a.patient_id,
      p_user.name AS patient_name,
      p_user.email AS patient_email,
      a.doctor_id,
      d_user.name AS doctor_name,
      d_user.email AS doctor_email,
      d.specialization AS doctor_specialization,
      a.appointment_date,
      a.reason,
      a.status,
      a.created_at,
      a.updated_at
    FROM appointments a
    INNER JOIN users p_user ON a.patient_id = p_user.id
    INNER JOIN users d_user ON a.doctor_id = d_user.id
    INNER JOIN doctors d ON d.user_id = d_user.id
    WHERE ${filterColumn} = ?
    ORDER BY a.appointment_date DESC
    `,
    [userId]
  );

  return rows;
}

/**
 * Updates an appointment status after enforcing ownership, state machine transitions,
 * and the doctor-note precondition for COMPLETED appointments.
 */
async function updateAppointmentStatus(appointmentId, doctorId, newStatus) {
  const appointment = await getAppointmentDetailsById(appointmentId);
  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  // Only the assigned doctor may change the appointment status
  if (appointment.doctor_id !== doctorId) {
    throw new ApiError(403, 'Forbidden: only the assigned doctor can update this appointment status.');
  }

  const allowedNextStatuses = ALLOWED_TRANSITIONS[appointment.status] || [];
  if (!allowedNextStatuses.includes(newStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from ${appointment.status} to ${newStatus}.`
    );
  }

  // Critical rule: an appointment can only be marked COMPLETED if the doctor has added at least one note
  if (newStatus === 'COMPLETED') {
    const [noteRows] = await pool.execute(
      'SELECT id FROM doctor_notes WHERE appointment_id = ? LIMIT 1',
      [appointmentId]
    );
    if (noteRows.length === 0) {
      throw new ApiError(
        400,
        'Cannot mark appointment as COMPLETED before adding at least one doctor note.'
      );
    }
  }

  await pool.execute('UPDATE appointments SET status = ? WHERE id = ?', [
    newStatus,
    appointmentId,
  ]);

  const updatedAppointment = await getAppointmentDetailsById(appointmentId);

  // Non-blocking email notification to the patient on ACCEPTED or REJECTED
  if (newStatus === 'ACCEPTED' || newStatus === 'REJECTED') {
    emailService.sendAppointmentStatusNotification({
      patientEmail: updatedAppointment.patient_email,
      patientName: updatedAppointment.patient_name,
      doctorName: updatedAppointment.doctor_name,
      appointmentDate: updatedAppointment.appointment_date,
      status: newStatus,
    });
  }

  return updatedAppointment;
}

module.exports = {
  createAppointment,
  listAppointmentsForUser,
  updateAppointmentStatus,
  getAppointmentDetailsById,
};
