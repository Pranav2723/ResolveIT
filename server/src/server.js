import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createTicketRouter } from './routes/ticketRoutes.js';

const app = createApp({
  clientOrigin: env.clientOrigin,
  authRouter: createAuthRouter({ jwtSecret: env.jwtSecret, jwtExpiresIn: env.jwtExpiresIn, nodeEnv: env.nodeEnv }),
  ticketRouter: createTicketRouter({ jwtSecret: env.jwtSecret }),
});

async function startServer() {
  await connectDatabase(env.mongoUri);

  const server = app.listen(env.port, () => {
    console.info(`ResolveIT API listening on port ${env.port}.`);
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`Received ${signal}; closing the API server.`);

    server.close(async () => {
      try {
        await disconnectDatabase();
        process.exitCode = 0;
      } catch {
        process.exitCode = 1;
      }
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch(() => {
  // Do not print raw connection errors, which may contain deployment details.
  console.error('ResolveIT API could not start. Check MONGODB_URI and database access.');
  process.exitCode = 1;
});
