import { Router } from 'express';
import type { BookingController } from '../controllers/booking.controller';
import type { EventController } from '../controllers/event.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { bookTicketsSchema } from '../validators/booking.validators';
import { idParamSchema } from '../validators/common.validators';
import {
  addSeatsSchema,
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validators';

export function eventRoutes(events: EventController, bookings: BookingController): Router {
  const router = Router();
  const adminOnly = requireRole('admin');
  const withId = validate(idParamSchema, 'params');

  router.use(authenticate);

  router.get('/', validate(listEventsQuerySchema, 'query'), events.list);
  router.get('/search', validate(searchEventsQuerySchema, 'query'), events.search);
  router.post('/', adminOnly, validate(createEventSchema), events.create);
  router.get('/:id', withId, events.getById);
  router.put('/:id', adminOnly, withId, validate(updateEventSchema), events.update);
  router.delete('/:id', adminOnly, withId, events.delete);
  router.post('/:id/book', withId, validate(bookTicketsSchema), bookings.book);
  router.post('/:id/add-seats', adminOnly, withId, validate(addSeatsSchema), events.addSeats);

  return router;
}
