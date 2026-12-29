const express = require('express');
const patientController = require('../controllers/patient.controller');
const reportController = require('../controllers/report.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  updatePatientProfileSchema,
  patientIdParamSchema,
} = require('../validators/patient.validator');

const router = express.Router();

// Authenticated patient endpoints
router.get('/me', authenticate, authorize('PATIENT'), patientController.getMyProfile);
router.put(
  '/me',
  authenticate,
  authorize('PATIENT'),
  validate(updatePatientProfileSchema),
  patientController.updateMyProfile
);

// Authorized doctor endpoints to view a patient's profile and reports
router.get(
  '/:patientId',
  authenticate,
  authorize('DOCTOR'),
  validate(patientIdParamSchema, 'params'),
  patientController.getPatientById
);

router.get(
  '/:patientId/reports',
  authenticate,
  authorize('DOCTOR'),
  validate(patientIdParamSchema, 'params'),
  reportController.getPatientReports
);

module.exports = router;
