import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';

export function createApp({ clientOrigin = 'http://localhost:5173', authRouter = express.Router(), ticketRouter = express.Router() } = {}) {
  const app = express();

  app.disable('x-powered-by');
  // Forwarded client IPs are untrusted until a deployment's exact proxy chain is configured.
  app.set('trust proxy', false);
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', healthRoutes);
  app.use('/api/auth', authRouter);
  app.use('/api/tickets', ticketRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
