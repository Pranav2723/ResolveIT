import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createAuthenticate } from '../src/middleware/authenticate.js';
import { assertOwnerOrAdmin, requireOwnerOrAdmin, requireRole } from '../src/middleware/authorize.js';
import { createLoginAttemptStore } from '../src/security/loginAttemptStore.js';
import { createAuthRouter } from '../src/routes/authRoutes.js';
import { validatePasswordHashRounds } from '../src/controllers/authController.js';

const testPassword = 'correct horse battery staple';

function duplicateKeyError() {
  const error = new Error('Duplicate email index');
  error.code = 11000;
  error.keyPattern = { email: 1 };
  return error;
}

function createFakeUserModel({ failCreateWithDuplicate = false } = {}) {
  const users = new Map();
  let shouldFailCreate = failCreateWithDuplicate;

  return {
    users,
    async findOne({ email }) {
      const user = [...users.values()].find((entry) => entry.email === email);
      return user ? { ...user } : null;
    },
    async findById(id) {
      const user = users.get(String(id));
      return user ? { ...user } : null;
    },
    async create(input) {
      if (shouldFailCreate) {
        shouldFailCreate = false;
        throw duplicateKeyError();
      }
      if ([...users.values()].some((entry) => entry.email === input.email)) throw duplicateKeyError();

      const user = {
        _id: new mongoose.Types.ObjectId(),
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
        createdAt: new Date(),
      };
      users.set(String(user._id), user);
      return { ...user };
    },
  };
}

function seedUser(UserModel, { role = 'employee', email = `${role}@example.test` } = {}) {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: role === 'admin' ? 'ResolveIT Admin' : 'ResolveIT Employee',
    email,
    passwordHash: 'test-only-hash',
    role,
    createdAt: new Date(),
  };
  UserModel.users.set(String(user._id), user);
  return user;
}

function createTestApp({
  UserModel = createFakeUserModel(),
  jwtSecret = randomBytes(32).toString('hex'),
  passwordHasher = bcrypt,
  loginAttemptStore,
  rateLimiters,
} = {}) {
  const authRouter = createAuthRouter({
    UserModel,
    jwtSecret,
    jwtExpiresIn: '20m',
    passwordHashRounds: 4,
    nodeEnv: 'test',
    passwordHasher,
    ...(loginAttemptStore ? { loginAttemptStore } : {}),
    ...(rateLimiters ? { rateLimiters } : {}),
  });
  return { app: createApp({ clientOrigin: 'http://localhost:5173', authRouter }), UserModel, jwtSecret };
}

async function startServer(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    },
  };
}

async function requestJson(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json() };
}

test('oversized valid JSON requests return a safe 413 before registration logic runs', async () => {
  const UserModel = createFakeUserModel();
  let userModelCalls = 0;
  const originalFindOne = UserModel.findOne.bind(UserModel);
  const originalCreate = UserModel.create.bind(UserModel);
  UserModel.findOne = async (...args) => {
    userModelCalls += 1;
    return originalFindOne(...args);
  };
  UserModel.create = async (...args) => {
    userModelCalls += 1;
    return originalCreate(...args);
  };

  const context = createTestApp({ UserModel });
  const server = await startServer(context.app);
  const secretSentinel = 'PRIVATE_REQUEST_SENTINEL_';
  try {
    const result = await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: `${secretSentinel}${'x'.repeat(110 * 1024)}`,
        email: 'oversized@example.test',
        password: testPassword,
      },
    });

    assert.equal(result.status, 413);
    assert.deepEqual(result.body, { error: { message: 'Request body is too large.' } });
    assert.equal(JSON.stringify(result.body).includes(secretSentinel), false);
    assert.equal(userModelCalls, 0);
  } finally {
    await server.close();
  }
});

function signTestToken(userId, secret, expiresIn = '20m') {
  return jwt.sign({ sub: String(userId) }, secret, {
    algorithm: 'HS256',
    expiresIn,
    issuer: 'resolveit-api',
    audience: 'resolveit-client',
  });
}

function unsignedToken(payload) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.`;
}

test('registration creates an employee and never returns the password hash', async () => {
  const context = createTestApp();
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: ' Asha.Rao@example.test ', password: testPassword },
    });

    assert.equal(result.status, 201);
    assert.equal(result.body.user.name, 'Asha Rao');
    assert.equal(result.body.user.email, 'asha.rao@example.test');
    assert.equal(result.body.user.role, 'employee');
    assert.equal(result.body.tokenType, 'Bearer');
    assert.equal(result.body.expiresIn, '20m');
    assert.equal('passwordHash' in result.body.user, false);
    assert.equal(JSON.stringify(result.body).includes(testPassword), false);

    const storedUser = [...context.UserModel.users.values()][0];
    assert.notEqual(storedUser.passwordHash, testPassword);
    assert.equal(await bcrypt.compare(testPassword, storedUser.passwordHash), true);
  } finally {
    await server.close();
  }
});

test('invalid registration data returns 400 without echoing submitted values', async () => {
  const context = createTestApp();
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: 'short' },
    });
    assert.equal(result.status, 400);
    assert.equal(result.body.error.message, 'Request validation failed.');
    assert.ok(Array.isArray(result.body.error.details));
    assert.equal(JSON.stringify(result.body).includes('short'), false);
    assert.equal(context.UserModel.users.size, 0);
  } finally {
    await server.close();
  }
});

test('registration rejects a client-supplied privileged role', async () => {
  const context = createTestApp();
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: 'asha@example.test', password: testPassword, role: 'admin' },
    });
    assert.equal(result.status, 400);
    assert.equal(context.UserModel.users.size, 0);
  } finally {
    await server.close();
  }
});

test('duplicate registration returns a safe 409 response', async () => {
  const context = createTestApp();
  const server = await startServer(context.app);
  try {
    const registration = { name: 'Asha Rao', email: 'asha@example.test', password: testPassword };
    assert.equal((await requestJson(server.baseUrl, '/api/auth/register', { method: 'POST', body: registration })).status, 201);
    const duplicate = await requestJson(server.baseUrl, '/api/auth/register', { method: 'POST', body: registration });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.error.message, 'An account with this email already exists.');
    assert.equal(JSON.stringify(duplicate.body).includes('email_1'), false);
  } finally {
    await server.close();
  }
});

test('a MongoDB E11000 race on email creation returns the same safe 409 response', async () => {
  const context = createTestApp({ UserModel: createFakeUserModel({ failCreateWithDuplicate: true }) });
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: 'asha@example.test', password: testPassword },
    });
    assert.equal(result.status, 409);
    assert.equal(result.body.error.message, 'An account with this email already exists.');
    assert.equal(JSON.stringify(result.body).includes('Duplicate email index'), false);
  } finally {
    await server.close();
  }
});

test('login succeeds with the correct password and excludes the password hash', async () => {
  const context = createTestApp();
  const server = await startServer(context.app);
  try {
    await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: 'asha@example.test', password: testPassword },
    });
    const result = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'ASHA@example.test', password: testPassword },
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.user.email, 'asha@example.test');
    assert.equal('passwordHash' in result.body.user, false);
    assert.ok(result.body.token);

    const currentUser = await requestJson(server.baseUrl, '/api/auth/me', { token: result.body.token });
    assert.equal(currentUser.status, 200);
    assert.equal(currentUser.body.user.id, result.body.user.id);
    assert.equal('passwordHash' in currentUser.body.user, false);
  } finally {
    await server.close();
  }
});

test('login rejects an incorrect password with a generic 401 response', async () => {
  const context = createTestApp();
  const server = await startServer(context.app);
  try {
    await requestJson(server.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Asha Rao', email: 'asha@example.test', password: testPassword },
    });
    const result = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'asha@example.test', password: 'another valid password' },
    });
    assert.equal(result.status, 401);
    assert.equal(result.body.error.message, 'Invalid email or password.');
  } finally {
    await server.close();
  }
});

test('login always compares a valid bcrypt hash for known and unknown accounts', async () => {
  const UserModel = createFakeUserModel();
  const user = seedUser(UserModel, { email: 'known@example.test' });
  user.passwordHash = await bcrypt.hash(testPassword, 4);
  const comparedHashes = [];
  const passwordHasher = {
    hash: (password, rounds) => bcrypt.hash(password, rounds),
    async compare(password, passwordHash) {
      comparedHashes.push(passwordHash);
      return bcrypt.compare(password, passwordHash);
    },
  };
  const context = createTestApp({ UserModel, passwordHasher });
  const server = await startServer(context.app);
  try {
    const known = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: user.email, password: 'incorrect password' },
    });
    const unknown = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'unknown@example.test', password: 'incorrect password' },
    });

    assert.equal(known.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(known.body.error.message, 'Invalid email or password.');
    assert.equal(unknown.body.error.message, known.body.error.message);
    assert.equal(comparedHashes.length, 2);
    assert.equal(comparedHashes[0], user.passwordHash);
    assert.notEqual(comparedHashes[1], user.passwordHash);
    assert.equal(bcrypt.getRounds(comparedHashes[1]), 4);
  } finally {
    await server.close();
  }
});

test('per-account failed-login throttling is normalized, temporary, and reset after success', async () => {
  const UserModel = createFakeUserModel();
  const user = seedUser(UserModel, { email: 'known@example.test' });
  user.passwordHash = await bcrypt.hash(testPassword, 4);
  let now = 1_000;
  const loginAttemptStore = createLoginAttemptStore({
    failureLimit: 2,
    failureWindowMs: 60_000,
    lockoutDurationMs: 60_000,
    maxEntries: 10,
    now: () => now,
  });
  const context = createTestApp({ UserModel, loginAttemptStore });
  const server = await startServer(context.app);
  try {
    const wrongCredentials = { email: ' KNOWN@example.test ', password: 'incorrect password' };
    const first = await requestJson(server.baseUrl, '/api/auth/login', { method: 'POST', body: wrongCredentials });
    const second = await requestJson(server.baseUrl, '/api/auth/login', { method: 'POST', body: wrongCredentials });
    const blocked = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: user.email, password: testPassword },
    });
    assert.equal(first.status, 401);
    assert.equal(second.status, 401);
    assert.equal(blocked.status, 401);
    assert.equal(blocked.body.error.message, first.body.error.message);

    now += 60_001;
    const afterExpiry = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: user.email, password: testPassword },
    });
    assert.equal(afterExpiry.status, 200);

    const nextFailure = await requestJson(server.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: user.email, password: 'incorrect password' },
    });
    assert.equal(nextFailure.status, 401);
    assert.equal(loginAttemptStore.isBlocked(user.email), false);
  } finally {
    await server.close();
  }
});

test('per-account attempt store expires entries and keeps its memory bound', () => {
  let now = 0;
  const store = createLoginAttemptStore({
    failureLimit: 1,
    failureWindowMs: 100,
    lockoutDurationMs: 100,
    maxEntries: 2,
    cleanupIntervalMs: 10,
    now: () => now,
  });
  store.recordFailure(' First@Example.test ');
  assert.equal(store.isBlocked('first@example.test'), true);
  store.recordFailure('second@example.test');
  store.recordFailure('third@example.test');
  assert.equal(store.size, 2);
  assert.equal(store.isBlocked('FIRST@example.test'), false);

  now = 1_000;
  assert.equal(store.size, 0);
});

test('bcrypt cost is fixed at 12 outside isolated test configuration and bounded in tests', () => {
  assert.equal(validatePasswordHashRounds(12, { nodeEnv: 'production' }), 12);
  assert.throws(() => validatePasswordHashRounds(4, { nodeEnv: 'production' }), /must be 12/);
  assert.throws(() => validatePasswordHashRounds(13, { nodeEnv: 'production' }), /must be 12/);
  assert.equal(validatePasswordHashRounds(4, { nodeEnv: 'test' }), 4);
  assert.equal(validatePasswordHashRounds(16, { nodeEnv: 'test' }), 16);
  for (const invalidRounds of [3, 17, 12.5, '12', Number.NaN]) {
    assert.throws(() => validatePasswordHashRounds(invalidRounds, { nodeEnv: 'test' }), /integer from 4 through 16/);
  }
});

test('missing, malformed, and expired Bearer tokens return 401', async () => {
  const context = createTestApp();
  const user = seedUser(context.UserModel);
  const server = await startServer(context.app);
  try {
    const missing = await requestJson(server.baseUrl, '/api/auth/me');
    const malformed = await requestJson(server.baseUrl, '/api/auth/me', { token: 'not.a.jwt' });
    const expiredToken = signTestToken(user._id, context.jwtSecret, -1);
    const expired = await requestJson(server.baseUrl, '/api/auth/me', { token: expiredToken });
    assert.equal(missing.status, 401);
    assert.equal(malformed.status, 401);
    assert.equal(expired.status, 401);
    assert.equal(expired.body.error.message, 'Invalid or expired authentication token.');
  } finally {
    await server.close();
  }
});

test('JWT verification rejects unsigned, unsupported, wrongly signed, mismatched, tampered, and expired tokens safely', async () => {
  const context = createTestApp();
  const user = seedUser(context.UserModel);
  const server = await startServer(context.app);
  try {
    const standardClaims = {
      sub: String(user._id),
      issuer: 'resolveit-api',
      audience: 'resolveit-client',
      expiresIn: '20m',
    };
    const unsupportedAlgorithm = jwt.sign(
      { sub: standardClaims.sub },
      context.jwtSecret,
      { algorithm: 'HS384', issuer: standardClaims.issuer, audience: standardClaims.audience, expiresIn: standardClaims.expiresIn },
    );
    const wrongIssuer = jwt.sign({ sub: standardClaims.sub }, context.jwtSecret, {
      algorithm: 'HS256', issuer: 'wrong-issuer', audience: standardClaims.audience, expiresIn: standardClaims.expiresIn,
    });
    const wrongAudience = jwt.sign({ sub: standardClaims.sub }, context.jwtSecret, {
      algorithm: 'HS256', issuer: standardClaims.issuer, audience: 'wrong-audience', expiresIn: standardClaims.expiresIn,
    });
    const validToken = signTestToken(user._id, context.jwtSecret);
    const segments = validToken.split('.');
    segments[2] = `${segments[2][0] === 'A' ? 'B' : 'A'}${segments[2].slice(1)}`;
    const tamperedSignature = segments.join('.');
    const invalidTokens = [
      unsignedToken({ sub: standardClaims.sub, iss: standardClaims.issuer, aud: standardClaims.audience, exp: Math.floor(Date.now() / 1000) + 1200 }),
      unsupportedAlgorithm,
      signTestToken(user._id, randomBytes(32).toString('hex')),
      wrongIssuer,
      wrongAudience,
      tamperedSignature,
      signTestToken(user._id, context.jwtSecret, -1),
    ];

    for (const token of invalidTokens) {
      const result = await requestJson(server.baseUrl, '/api/auth/me', { token });
      assert.equal(result.status, 401);
      assert.equal(result.body.error.message, 'Invalid or expired authentication token.');
      assert.equal(JSON.stringify(result.body).includes('JsonWebTokenError'), false);
    }
  } finally {
    await server.close();
  }
});

test('role and ownership middleware deny unauthorized access and permit authorized access', async () => {
  const UserModel = createFakeUserModel();
  const employee = seedUser(UserModel, { role: 'employee', email: 'employee@example.test' });
  const admin = seedUser(UserModel, { role: 'admin', email: 'admin@example.test' });
  const jwtSecret = randomBytes(32).toString('hex');
  const authRouter = createAuthRouter({ UserModel, jwtSecret, passwordHashRounds: 4, nodeEnv: 'test' });
  const authenticate = createAuthenticate({ UserModel, jwtSecret });
  authRouter.get('/admin-check', authenticate, requireRole('admin'), (_req, res) => res.json({ access: 'granted' }));
  authRouter.get('/owner-check/:ownerId', authenticate, requireOwnerOrAdmin((req) => req.params.ownerId), (_req, res) => res.json({ access: 'granted' }));
  const server = await startServer(createApp({ authRouter }));
  try {
    const employeeToken = signTestToken(employee._id, jwtSecret);
    const adminToken = signTestToken(admin._id, jwtSecret);
    assert.equal((await requestJson(server.baseUrl, '/api/auth/admin-check', { token: employeeToken })).status, 403);
    assert.equal((await requestJson(server.baseUrl, '/api/auth/admin-check', { token: adminToken })).status, 200);
    assert.equal((await requestJson(server.baseUrl, `/api/auth/owner-check/${employee._id}`, { token: employeeToken })).status, 200);
    assert.equal((await requestJson(server.baseUrl, `/api/auth/owner-check/${admin._id}`, { token: employeeToken })).status, 403);
    assert.equal((await requestJson(server.baseUrl, `/api/auth/owner-check/${employee._id}`, { token: adminToken })).status, 200);
    assert.doesNotThrow(() => assertOwnerOrAdmin(admin, employee._id));
    assert.throws(() => assertOwnerOrAdmin(employee, admin._id), { statusCode: 403 });
  } finally {
    await server.close();
  }
});

test('authentication rate limit returns a centralized 429 response', async () => {
  const { UserModel, jwtSecret } = createTestApp();
  const authRouter = createAuthRouter({ UserModel, jwtSecret, passwordHashRounds: 4, nodeEnv: 'test' });
  const server = await startServer(createApp({ authRouter }));
  try {
    const attempt = { email: 'missing@example.test', password: testPassword };
    for (let index = 0; index < 5; index += 1) {
      assert.equal((await requestJson(server.baseUrl, '/api/auth/login', { method: 'POST', body: attempt })).status, 401);
    }
    const limited = await requestJson(server.baseUrl, '/api/auth/login', { method: 'POST', body: attempt });
    assert.equal(limited.status, 429);
    assert.equal(limited.body.error.message, 'Too many authentication attempts. Please try again later.');
  } finally {
    await server.close();
  }
});
