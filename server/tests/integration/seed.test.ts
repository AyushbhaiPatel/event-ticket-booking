import { EventModel } from '../../src/models/event.model';
import { UserModel } from '../../src/models/user.model';
import { seedDatabase } from '../../src/services/seed.service';
import { verifyPassword } from '../../src/utils/password';
import { useTestDatabase } from '../helpers/db';

useTestDatabase();

const options = {
  admin: { email: 'Admin@Example.com', password: 'Admin@12345' },
  demoUser: { email: 'user@example.com', password: 'User@12345' },
  now: new Date('2030-01-01T00:00:00Z'),
};

describe('seedDatabase', () => {
  it('creates an admin, a demo user and upcoming sample events', async () => {
    const summary = await seedDatabase(options);

    const admin = await UserModel.findOne({ email: 'admin@example.com' });
    expect(admin?.role).toBe('admin');
    expect(await verifyPassword('Admin@12345', admin!.passwordHash)).toBe(true);
    expect((await UserModel.findOne({ email: 'user@example.com' }))?.role).toBe('user');

    const events = await EventModel.find();
    expect(events.length).toBeGreaterThanOrEqual(8);
    expect(events.every((e) => e.dateTime > options.now)).toBe(true);
    expect(new Set(events.map((e) => e.category)).size).toBeGreaterThanOrEqual(4);
    expect(summary).toEqual({ users: 2, events: events.length });
  });

  it('is idempotent: running it twice does not duplicate anything', async () => {
    await seedDatabase(options);
    await seedDatabase(options);

    expect(await UserModel.countDocuments()).toBe(2);
    expect(await EventModel.countDocuments({})).toBe((await seedDatabase(options)).events);
  });
});
