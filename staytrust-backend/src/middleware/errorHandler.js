import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) =>
  next(new ApiError(404, `Route not found: ${req.method} ${req.path}`));

export function errorHandler(err, _req, res, _next) {
  let { status = 500, message, errors } = err;

  if (err.type === 'entity.parse.failed') {
    message = 'Malformed JSON body';
  } else if (err.code === 11000) {
    status = 409;
    if (err.keyPattern?.email) message = 'Email is already registered';
    else if (err.keyPattern?.authorId) message = 'You have already reviewed this stay';
    else if (err.keyPattern?.tenantId) message = 'You already have an open stay for this property';
    else message = 'Duplicate record';
    errors = undefined;
  } else if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    status = 400;
    message = 'Validation failed';
    errors = undefined;
  }

  if (status >= 500) {
    console.error(err);
    message = 'Internal server error'; // never leak internals
    errors = undefined;
  }

  res.status(status).json({ success: false, message, ...(errors && { errors }) });
}
