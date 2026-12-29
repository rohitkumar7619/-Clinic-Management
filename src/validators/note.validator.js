const Joi = require('joi');

const appointmentIdParamSchema = Joi.object({
  appointmentId: Joi.number().integer().positive().required(),
});

const createNoteSchema = Joi.object({
  note: Joi.string().trim().min(2).max(5000).required().messages({
    'any.required': 'Note content is required.',
    'string.empty': 'Note content cannot be empty.',
  }),
});

module.exports = {
  appointmentIdParamSchema,
  createNoteSchema,
};
