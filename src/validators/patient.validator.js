const Joi = require('joi');

const updatePatientProfileSchema = Joi.object({
  date_of_birth: Joi.date().iso().max('now').allow(null).optional(),
  blood_group: Joi.string()
    .valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
    .allow(null, '')
    .optional(),
  allergies: Joi.string().trim().max(2000).allow(null, '').optional(),
})
  .min(1)
  .messages({
    'object.min': 'Provide at least one field (date_of_birth, blood_group, or allergies) to update.',
  });

const patientIdParamSchema = Joi.object({
  patientId: Joi.number().integer().positive().required(),
});

module.exports = {
  updatePatientProfileSchema,
  patientIdParamSchema,
};
