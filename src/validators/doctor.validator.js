const Joi = require('joi');

const searchDoctorsQuerySchema = Joi.object({
  specialization: Joi.string().trim().max(150).optional().allow(''),
});

module.exports = {
  searchDoctorsQuerySchema,
};
