import { Router } from 'express';
import type { Container } from '../container';
import { authRoutes } from './auth.routes';

export function apiRouter({ controllers }: Container): Router {
  const router = Router();
  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  router.use('/auth', authRoutes(controllers.auth));
  return router;
}
