import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

const serverEnvPath = fileURLToPath(new URL('../../.env', import.meta.url));
dotenv.config({ path: serverEnvPath, quiet: true });

const rawPort = process.env.PORT ?? '5001';
const parsedPort = Number(rawPort);
if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

const mongoUri = process.env.MONGODB_URI?.trim();
if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//i.test(mongoUri) || /YOUR_|<[^>]+>/i.test(mongoUri)) {
  throw new Error('MONGODB_URI must contain a complete MongoDB connection string in server/.env.');
}

const jwtSecret = process.env.JWT_SECRET?.trim();
if (!jwtSecret || jwtSecret.length < 32 || /replace-with-/i.test(jwtSecret)) {
  throw new Error('JWT_SECRET must be set to a secret with at least 32 characters in server/.env.');
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? '1h';
if (!/^[1-9]\d*(?:s|m|h|d)$/.test(jwtExpiresIn)) {
  throw new Error('JWT_EXPIRES_IN must be a positive duration such as 15m, 1h, or 7d.');
}

let clientOrigin;
try {
  const parsedOrigin = new URL(process.env.CLIENT_ORIGIN ?? 'http://localhost:5173');
  if (!['http:', 'https:'].includes(parsedOrigin.protocol)) throw new Error();
  clientOrigin = parsedOrigin.origin;
} catch {
  throw new Error('CLIENT_ORIGIN must be a valid HTTP or HTTPS origin.');
}

export const env = Object.freeze({
  nodeEnv,
  port: parsedPort,
  mongoUri,
  jwtSecret,
  jwtExpiresIn,
  clientOrigin,
});
