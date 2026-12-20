import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

const invalidTokenError = () => new AppError('Invalid or expired authentication token.', 401);

export function createAuthenticate({ UserModel, jwtSecret, issuer = 'resolveit-api', audience = 'resolveit-client' }) {
  if (!UserModel || !jwtSecret) {
    throw new TypeError('UserModel and jwtSecret are required to create authentication middleware.');
  }

  return async (req, _res, next) => {
    const authorization = req.get('authorization');
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) return next(new AppError('A valid Bearer token is required.', 401));

    let claims;
    try {
      claims = jwt.verify(match[1], jwtSecret, {
        algorithms: ['HS256'],
        issuer,
        audience,
      });
    } catch {
      return next(invalidTokenError());
    }

    if (typeof claims !== 'object' || typeof claims.sub !== 'string' || !/^[\da-f]{24}$/i.test(claims.sub)) {
      return next(invalidTokenError());
    }

    try {
      let query = UserModel.findById(claims.sub);
      if (query && typeof query.select === 'function') query = query.select('-passwordHash');
      const user = await query;
      if (!user) return next(invalidTokenError());

      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}
