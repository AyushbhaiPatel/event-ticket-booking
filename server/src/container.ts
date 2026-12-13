import { AuthController } from './controllers/auth.controller';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';

/**
 * Composition root: the only place that knows how concrete repositories,
 * services and controllers are wired together.
 */
export function buildContainer() {
  const userRepository = new UserRepository();
  const authService = new AuthService(userRepository);

  return {
    controllers: {
      auth: new AuthController(authService),
    },
  };
}

export type Container = ReturnType<typeof buildContainer>;
