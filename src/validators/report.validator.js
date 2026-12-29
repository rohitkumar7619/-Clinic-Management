const Joi = require('joi');

const createReportSchema = Joi.object({
  title: Joi.string().trim().min(2).max(255).required().messages({
    'any.required': 'Report title is required.',
    'string.empty': 'Report title cannot be empty.',
  }),
});

const reportIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  createReportSchema,
  reportIdParamSchema,
};
