const Joi = require('joi');

const createAppointmentSchema = Joi.object({
  doctor_id: Joi.number().integer().positive().required(),
  appointment_date: Joi.date().iso().greater('now').required().messages({
    'date.greater': 'appointment_date must be a valid future date and time.',
  }),
  reason: Joi.string().trim().min(3).max(1000).required(),
});

const updateAppointmentStatusSchema = Joi.object({
  status: Joi.string().valid('ACCEPTED', 'REJECTED', 'COMPLETED').required(),
});

const appointmentIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  createAppointmentSchema,
  updateAppointmentStatusSchema,
  appointmentIdParamSchema,
};
