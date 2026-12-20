import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorHandler.js';
import { createLoginAttemptStore, normalizeLoginEmail } from '../security/loginAttemptStore.js';

const duplicateEmailError = () => new AppError('An account with this email already exists.', 409);
const invalidCredentialsError = () => new AppError('Invalid email or password.', 401);
const DUMMY_LOGIN_PASSWORD = 'ResolveIT dummy password used only for bcrypt timing protection';

export function validatePasswordHashRounds(passwordHashRounds, { nodeEnv = 'production' } = {}) {
  if (nodeEnv === 'test') {
    if (!Number.isInteger(passwordHashRounds) || passwordHashRounds < 4 || passwordHashRounds > 16) {
      throw new TypeError('Test passwordHashRounds must be an integer from 4 through 16.');
    }
    return passwordHashRounds;
  }

  if (passwordHashRounds !== 12) {
    throw new TypeError('Production passwordHashRounds must be 12.');
  }
  return passwordHashRounds;
}

function withSelection(query, selection) {
  return query && typeof query.select === 'function' ? query.select(selection) : query;
}

export function toPublicUser(user) {
  const id = user?._id ?? user?.id;
  if (id === undefined || id === null) return null;

  return {
    id: String(id),
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.createdAt ? { createdAt: user.createdAt } : {}),
  };
}

export function createAuthController({
  UserModel,
  jwtSecret,
  jwtExpiresIn = '1h',
  jwtIssuer = 'resolveit-api',
  jwtAudience = 'resolveit-client',
  passwordHashRounds = 12,
  passwordHasher = bcrypt,
  loginAttemptStore = createLoginAttemptStore(),
  nodeEnv = 'production',
}) {
  if (!UserModel || !jwtSecret) {
    throw new TypeError('UserModel and jwtSecret are required to create the auth controller.');
  }
  validatePasswordHashRounds(passwordHashRounds, { nodeEnv });

  // One valid hash per controller keeps unknown-account and known-account failures
  // on a bcrypt comparison path with the same configured cost factor.
  const dummyPasswordHashPromise = passwordHasher.hash(DUMMY_LOGIN_PASSWORD, passwordHashRounds);

  function issueToken(user) {
    const id = user?._id ?? user?.id;
    return jwt.sign({ sub: String(id) }, jwtSecret, {
      algorithm: 'HS256',
      expiresIn: jwtExpiresIn,
      issuer: jwtIssuer,
      audience: jwtAudience,
    });
  }

  function authResponse(user) {
    return {
      user: toPublicUser(user),
      token: issueToken(user),
      tokenType: 'Bearer',
      expiresIn: jwtExpiresIn,
    };
  }

  async function register(req, res, next) {
    try {
      const { name, email, password } = req.body;
      const existingUser = await withSelection(UserModel.findOne({ email }), '_id');
      if (existingUser) throw duplicateEmailError();

      const passwordHash = await passwordHasher.hash(password, passwordHashRounds);
      let user;
      try {
        user = await UserModel.create({ name, email, passwordHash, role: 'employee' });
      } catch (error) {
        if (error?.code === 11000) throw duplicateEmailError();
        throw error;
      }

      res.status(201).json(authResponse(user));
    } catch (error) {
      next(error);
    }
  }

  async function login(req, res, next) {
    try {
      const { email: submittedEmail, password } = req.body;
      const email = normalizeLoginEmail(submittedEmail);
      const blocked = loginAttemptStore.isBlocked(email);
      const user = await withSelection(UserModel.findOne({ email }), '+passwordHash');
      const candidateHash = !blocked && user?.passwordHash ? user.passwordHash : await dummyPasswordHashPromise;
      const passwordMatches = await passwordHasher.compare(password, candidateHash);

      if (blocked || !user?.passwordHash || !passwordMatches) {
        if (!blocked) loginAttemptStore.recordFailure(email);
        throw invalidCredentialsError();
      }

      loginAttemptStore.reset(email);
      res.status(200).json(authResponse(user));
    } catch (error) {
      next(error);
    }
  }

  function getCurrentUser(req, res) {
    res.status(200).json({ user: toPublicUser(req.user) });
  }

  return { register, login, getCurrentUser };
}
