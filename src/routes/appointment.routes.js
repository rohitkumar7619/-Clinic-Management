const express = require('express');
const appointmentController = require('../controllers/appointment.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createAppointmentSchema,
  updateAppointmentStatusSchema,
  appointmentIdParamSchema,
} = require('../validators/appointment.validator');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('PATIENT'),
  validate(createAppointmentSchema),
  appointmentController.createAppointment
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT', 'DOCTOR'),
  appointmentController.getAppointments
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('DOCTOR'),
  validate(appointmentIdParamSchema, 'params'),
  validate(updateAppointmentStatusSchema),
  appointmentController.updateStatus
);

module.exports = router;
