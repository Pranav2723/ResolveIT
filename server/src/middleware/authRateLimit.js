import { rateLimit } from 'express-rate-limit';
import { AppError } from './errorHandler.js';

function createLimiter(limit, windowMs) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('Too many authentication attempts. Please try again later.', 429));
    },
  });
}

export function createAuthRateLimiters({ windowMs = 15 * 60 * 1000, loginLimit = 5, registrationLimit = 10 } = {}) {
  return {
    login: createLimiter(loginLimit, windowMs),
    registration: createLimiter(registrationLimit, windowMs),
  };
}
