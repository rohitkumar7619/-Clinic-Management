const fs = require('fs/promises');
const path = require('path');
const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { UPLOADS_DIR } = require('../middleware/upload.middleware');
const patientService = require('./patient.service');

/**
 * Safely deletes a file from disk if it exists, ignoring ENOENT.
 */
async function removeFileIfExists(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}

/**
 * Persists metadata for an uploaded medical report.
 */
async function createReport(patientId, title, file) {
  const [result] = await pool.execute(
    `
    INSERT INTO medical_reports
      (patient_id, title, file_name, original_name, file_path, mime_type, file_size)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      patientId,
      title,
      file.filename,
      file.originalname,
      file.filename, // Store relative filename inside uploads/ for portability
      file.mimetype,
      file.size,
    ]
  );

  const [rows] = await pool.execute(
    `
    SELECT id, patient_id, title, file_name, original_name, mime_type, file_size, created_at
    FROM medical_reports
    WHERE id = ?
    `,
    [result.insertId]
  );

  return rows[0];
}

/**
 * Lists all medical reports for a patient.
 */
async function listReportsByPatient(patientId) {
  const [rows] = await pool.execute(
    `
    SELECT id, patient_id, title, file_name, original_name, mime_type, file_size, created_at
    FROM medical_reports
    WHERE patient_id = ?
    ORDER BY created_at DESC
    `,
    [patientId]
  );

  return rows;
}

/**
 * Lists a patient's reports for an authorized doctor (ACCEPTED or COMPLETED appointment).
 */
async function listReportsForDoctor(doctorId, patientId) {
  const isAuthorized = await patientService.hasDoctorPatientRelationship(doctorId, patientId);
  if (!isAuthorized) {
    throw new ApiError(
      403,
      'Forbidden: you can only view reports for patients with an ACCEPTED or COMPLETED appointment.'
    );
  }

  return listReportsByPatient(patientId);
}

/**
 * Retrieves a report and verifies download authorization for the owning patient or an authorized doctor.
 */
async function getReportForDownload(reportId, user) {
  const [rows] = await pool.execute(
    `
    SELECT id, patient_id, title, file_name, original_name, file_path, mime_type, file_size, created_at
    FROM medical_reports
    WHERE id = ?
    `,
    [reportId]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Medical report not found.');
  }

  const report = rows[0];

  // Authorization check: owning patient OR doctor with ACCEPTED/COMPLETED appointment
  if (user.role === 'PATIENT') {
    if (report.patient_id !== user.id) {
      throw new ApiError(403, 'Forbidden: you do not have permission to download this report.');
    }
  } else if (user.role === 'DOCTOR') {
    const isAuthorized = await patientService.hasDoctorPatientRelationship(
      user.id,
      report.patient_id
    );
    if (!isAuthorized) {
      throw new ApiError(
        403,
        'Forbidden: you can only download reports for patients with an ACCEPTED or COMPLETED appointment.'
      );
    }
  } else {
    throw new ApiError(403, 'Forbidden.');
  }

  const resolvedPath = path.resolve(UPLOADS_DIR, path.basename(report.file_path));
  if (!resolvedPath.startsWith(UPLOADS_DIR)) {
    throw new ApiError(400, 'Invalid file path.');
  }

  try {
    await fs.access(resolvedPath);
  } catch {
    throw new ApiError(404, 'Report file is missing from storage.');
  }

  return {
    report,
    resolvedPath,
  };
}

/**
 * Deletes a medical report record and its physical file on disk.
 * Only the owning patient may delete their report.
 */
async function deleteReport(reportId, patientId) {
  const [rows] = await pool.execute(
    'SELECT id, patient_id, file_path FROM medical_reports WHERE id = ?',
    [reportId]
  );

  if (rows.length === 0) {
    throw new ApiError(404, 'Medical report not found.');
  }

  const report = rows[0];
  if (report.patient_id !== patientId) {
    throw new ApiError(403, 'Forbidden: you can only delete your own medical reports.');
  }

  const resolvedPath = path.resolve(UPLOADS_DIR, path.basename(report.file_path));
  await pool.execute('DELETE FROM medical_reports WHERE id = ?', [reportId]);
  await removeFileIfExists(resolvedPath);
}

module.exports = {
  createReport,
  listReportsByPatient,
  listReportsForDoctor,
  getReportForDownload,
  deleteReport,
  removeFileIfExists,
};
