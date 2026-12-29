const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/response');
const reportService = require('../services/report.service');
const { createReportSchema } = require('../validators/report.validator');

const uploadReport = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'A report file (PDF, JPG/JPEG, or PNG) is required in the "file" field.');
  }

  // Validate title after Multer parses multipart fields; clean up file on validation failure
  const { error, value } = createReportSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    await reportService.removeFileIfExists(req.file.path);
    const details = error.details.map((d) => d.message.replace(/"/g, "'")).join('; ');
    throw new ApiError(400, details);
  }

  const report = await reportService.createReport(req.user.id, value.title, req.file);
  return sendResponse(res, 201, true, 'Medical report uploaded successfully.', report);
});

const getMyReports = asyncHandler(async (req, res) => {
  const reports = await reportService.listReportsByPatient(req.user.id);
  return sendResponse(res, 200, true, 'Medical reports retrieved successfully.', reports);
});

const getPatientReports = asyncHandler(async (req, res) => {
  const reports = await reportService.listReportsForDoctor(
    req.user.id,
    Number(req.params.patientId)
  );
  return sendResponse(res, 200, true, 'Patient medical reports retrieved successfully.', reports);
});

const downloadReport = asyncHandler(async (req, res) => {
  const { report, resolvedPath } = await reportService.getReportForDownload(
    Number(req.params.id),
    req.user
  );
  return res.download(resolvedPath, report.original_name);
});

const deleteReport = asyncHandler(async (req, res) => {
  await reportService.deleteReport(Number(req.params.id), req.user.id);
  return sendResponse(res, 200, true, 'Medical report deleted successfully.');
});

module.exports = {
  uploadReport,
  getMyReports,
  getPatientReports,
  downloadReport,
  deleteReport,
};
