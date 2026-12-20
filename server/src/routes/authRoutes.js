import { Router } from 'express';
import { User } from '../models/User.js';
import { createAuthenticate } from '../middleware/authenticate.js';
import { createAuthRateLimiters } from '../middleware/authRateLimit.js';
import { validateBody } from '../middleware/validateRequest.js';
import { createAuthController } from '../controllers/authController.js';
import { loginSchema, registrationSchema } from '../validation/authValidation.js';

export function createAuthRouter({
  UserModel = User,
  jwtSecret,
  jwtExpiresIn = '1h',
  jwtIssuer = 'resolveit-api',
  jwtAudience = 'resolveit-client',
  passwordHashRounds = 12,
  rateLimiters = createAuthRateLimiters(),
  loginAttemptStore,
  passwordHasher,
  nodeEnv = 'production',
}) {
  const controller = createAuthController({
    UserModel,
    jwtSecret,
    jwtExpiresIn,
    jwtIssuer,
    jwtAudience,
    passwordHashRounds,
    ...(loginAttemptStore ? { loginAttemptStore } : {}),
    ...(passwordHasher ? { passwordHasher } : {}),
    nodeEnv,
  });
  const authenticate = createAuthenticate({ UserModel, jwtSecret, issuer: jwtIssuer, audience: jwtAudience });
  const router = Router();

  router.post('/register', rateLimiters.registration, validateBody(registrationSchema), controller.register);
  router.post('/login', rateLimiters.login, validateBody(loginSchema), controller.login);
  router.get('/me', authenticate, controller.getCurrentUser);

  return router;
}
