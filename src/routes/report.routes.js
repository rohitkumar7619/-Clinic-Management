const express = require('express');
const reportController = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { uploadSingleReport } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');
const { reportIdParamSchema } = require('../validators/report.validator');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('PATIENT'),
  uploadSingleReport,
  reportController.uploadReport
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT'),
  reportController.getMyReports
);

router.get(
  '/:id/download',
  authenticate,
  authorize('PATIENT', 'DOCTOR'),
  validate(reportIdParamSchema, 'params'),
  reportController.downloadReport
);

router.delete(
  '/:id',
  authenticate,
  authorize('PATIENT'),
  validate(reportIdParamSchema, 'params'),
  reportController.deleteReport
);

module.exports = router;
