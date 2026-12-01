import { validationResult } from 'express-validator';
import { AppError } from './errorHandler.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return next(new AppError(errors[0].message, 400, errors));
}
