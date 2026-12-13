import { config } from '../config/env';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { seedDatabase } from '../services/seed.service';

async function main(): Promise<void> {
  await connectDatabase(config.MONGODB_URI);
  const summary = await seedDatabase({
    admin: {
      email: process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345',
    },
    demoUser: {
      email: process.env.SEED_USER_EMAIL ?? 'user@example.com',
      password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    },
  });
  console.log(`Seeded ${summary.users} users and ${summary.events} events into ${config.MONGODB_URI}`);
  await disconnectDatabase();
}

main().catch(async (error) => {
  console.error('Seeding failed', error);
  await disconnectDatabase();
  process.exit(1);
});
