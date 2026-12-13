import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env';
import { buildContainer } from './container';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { apiRouter } from './routes';

/** Builds the Express application. Kept free of side effects so tests can create it freely. */
export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGIN.split(',').map((origin) => origin.trim()) }));
  app.use(express.json({ limit: '100kb' }));
  if (config.NODE_ENV === 'development') {
    app.use(morgan('dev'));
  }

  app.use('/api', apiRouter(buildContainer()));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
