import { Router } from 'express';
import type { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../validators/common.validators';

export function bookingRoutes(bookings: BookingController): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/me', bookings.listMine);
  router.post('/:id/cancel', validate(idParamSchema, 'params'), bookings.cancel);
  return router;
}
