const ApiError = require('../utils/ApiError');

/**
 * Validates request body, query, or params against a Joi schema.
 */
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => d.message.replace(/"/g, "'")).join('; ');
      return next(new ApiError(400, details));
    }

    req[source] = value;
    return next();
  };
}

module.exports = validate;
