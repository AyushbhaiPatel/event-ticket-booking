import { UserModel, type UserRole } from '../../src/models/user.model';
import { hashPassword } from '../../src/utils/password';
import { signToken } from '../../src/utils/token';

let sequence = 0;

/** Inserts a user straight into the database and returns it with a ready-to-use token. */
export async function createUserWithToken(role: UserRole = 'user') {
  sequence += 1;
  const user = await UserModel.create({
    name: `${role} ${sequence}`,
    email: `${role}${sequence}@example.com`,
    passwordHash: await hashPassword('password-123'),
    role,
  });
  return { user, token: signToken({ sub: user.id, role }), auth: `Bearer ${signToken({ sub: user.id, role })}` };
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

/** A valid create-event payload; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  sequence += 1;
  return {
    code: `EVT-${sequence}`,
    name: `Sample Event ${sequence}`,
    description: 'An evening to remember',
    venue: 'Town Hall, Pune',
    category: 'concert',
    dateTime: daysFromNow(10).toISOString(),
    price: 499,
    seatsAvailable: 100,
    ...overrides,
  };
}
