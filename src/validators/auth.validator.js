const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email({ tlds: { allow: false } }).max(255).required(),
  password: Joi.string().min(6).max(128).required(),
  role: Joi.string().valid('PATIENT', 'DOCTOR').required(),
  specialization: Joi.when('role', {
    is: 'DOCTOR',
    then: Joi.string().trim().min(2).max(150).required().messages({
      'any.required': 'Specialization is required when registering as a DOCTOR.',
      'string.empty': 'Specialization cannot be empty when registering as a DOCTOR.',
    }),
    otherwise: Joi.string().trim().max(150).optional().allow('', null),
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email({ tlds: { allow: false } }).required(),
  password: Joi.string().required(),
});

module.exports = {
  registerSchema,
  loginSchema,
};
