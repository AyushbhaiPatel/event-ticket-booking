import { AuthController } from './controllers/auth.controller';
import { BookingController } from './controllers/booking.controller';
import { EventController } from './controllers/event.controller';
import { BookingRepository } from './repositories/booking.repository';
import { EventRepository } from './repositories/event.repository';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';

/**
 * Composition root: the only place that knows how concrete repositories,
 * services and controllers are wired together.
 */
export function buildContainer() {
  const userRepository = new UserRepository();
  const eventRepository = new EventRepository();
  const bookingRepository = new BookingRepository();
  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository, bookingRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  return {
    controllers: {
      auth: new AuthController(authService),
      events: new EventController(eventService),
      bookings: new BookingController(bookingService),
    },
  };
}

export type Container = ReturnType<typeof buildContainer>;
