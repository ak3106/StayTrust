import { ApiError } from '../utils/ApiError.js';

/** validate({ body, query, params }). Parsed data lands on req.valid (req.query is read-only in Express 5). */
export const validate = (schemas) => (req, _res, next) => {
  req.valid = {};
  for (const [part, entry] of Object.entries(schemas)) {
    const schema = typeof entry === 'function' ? entry(req) : entry;
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      throw new ApiError(
        400,
        'Validation failed',
        result.error.issues.map((i) => ({ field: [part, ...i.path].join('.'), message: i.message }))
      );
    }
    req.valid[part] = result.data;
  }
  next();
};
