const { BadRequestError } = require('../errors/AppError');

/**
 * Validates request body, query, and/or params against provided Zod schemas.
 */
function validate({ body, query, params } = {}) {
  return function validateMiddleware(req, _res, next) {
    try {
      if (body) req.body = body.parse(req.body);
      if (query) req.query = query.parse(req.query);
      if (params) req.params = params.parse(req.params);
      return next();
    } catch (err) {
      if (err && err.name === 'ZodError') {
        return next(err);
      }
      return next(new BadRequestError('Invalid request payload'));
    }
  };
}

module.exports = validate;
