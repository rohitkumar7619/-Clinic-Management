const express = require('express');
const noteController = require('../controllers/note.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  appointmentIdParamSchema,
  createNoteSchema,
} = require('../validators/note.validator');

// mergeParams allows access to :appointmentId from parent appointment router
const router = express.Router({ mergeParams: true });

router.post(
  '/',
  authenticate,
  authorize('DOCTOR'),
  validate(appointmentIdParamSchema, 'params'),
  validate(createNoteSchema),
  noteController.createNote
);

router.get(
  '/',
  authenticate,
  authorize('PATIENT', 'DOCTOR'),
  validate(appointmentIdParamSchema, 'params'),
  noteController.getNotes
);

module.exports = router;
