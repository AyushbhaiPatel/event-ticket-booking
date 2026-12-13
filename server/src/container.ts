import { AuthController } from './controllers/auth.controller';
import { EventController } from './controllers/event.controller';
import { EventRepository } from './repositories/event.repository';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { EventService } from './services/event.service';

/**
 * Composition root: the only place that knows how concrete repositories,
 * services and controllers are wired together.
 */
export function buildContainer() {
  const userRepository = new UserRepository();
  const eventRepository = new EventRepository();
  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository);

  return {
    controllers: {
      auth: new AuthController(authService),
      events: new EventController(eventService),
    },
  };
}

export type Container = ReturnType<typeof buildContainer>;
