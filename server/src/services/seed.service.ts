import { EventModel, type EventCategory } from '../models/event.model';
import { UserModel, type UserRole } from '../models/user.model';
import { hashPassword } from '../utils/password';

interface Credentials {
  email: string;
  password: string;
}

export interface SeedOptions {
  admin: Credentials;
  demoUser: Credentials;
  now?: Date;
}

interface SampleEvent {
  code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  daysAhead: number;
  hour: number;
  price: number;
  seatsAvailable: number;
}

const SAMPLE_EVENTS: SampleEvent[] = [
  { code: 'SUNBURN-26', name: 'Sunburn Arena Night', description: 'Headline EDM set with a full light show.', venue: 'NSCI Dome, Mumbai', category: 'concert', daysAhead: 6, hour: 19, price: 2499, seatsAvailable: 400 },
  { code: 'JSCONF-IN', name: 'JSConf India', description: 'Two tracks of JavaScript, TypeScript and web platform talks.', venue: 'Bangalore International Exhibition Centre', category: 'conference', daysAhead: 21, hour: 9, price: 3999, seatsAvailable: 250 },
  { code: 'IPL-FINAL', name: 'T20 League Final', description: 'The season decider under the lights.', venue: 'Wankhede Stadium, Mumbai', category: 'sports', daysAhead: 35, hour: 19, price: 1800, seatsAvailable: 1200 },
  { code: 'HAMLET-PR', name: 'Hamlet', description: 'A modern staging of the Shakespeare classic.', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', daysAhead: 9, hour: 20, price: 650, seatsAvailable: 120 },
  { code: 'STANDUP-01', name: 'Late Night Stand-up', description: 'Four comics, one mic, no filter.', venue: 'The Habitat, Mumbai', category: 'comedy', daysAhead: 3, hour: 21, price: 499, seatsAvailable: 8 },
  { code: 'NH7-PUNE', name: 'NH7 Weekender', description: 'Three stages of indie, rock and electronic music.', venue: 'Mahalakshmi Lawns, Pune', category: 'festival', daysAhead: 48, hour: 15, price: 3200, seatsAvailable: 900 },
  { code: 'REACT-WS', name: 'React Testing Workshop', description: 'Hands-on TDD with Vitest and Testing Library.', venue: 'Incubyte HQ, Ahmedabad', category: 'workshop', daysAhead: 14, hour: 10, price: 0, seatsAvailable: 30 },
  { code: 'JAZZ-BLR', name: 'Jazz by the Lake', description: 'An open-air evening of jazz standards.', venue: 'Ulsoor Lake Amphitheatre, Bengaluru', category: 'concert', daysAhead: 27, hour: 18, price: 899, seatsAvailable: 0 },
  { code: 'DEVOPS-SUM', name: 'DevOps Summit', description: 'Platform engineering, CI/CD and observability.', venue: 'HICC, Hyderabad', category: 'conference', daysAhead: 60, hour: 9, price: 2999, seatsAvailable: 300 },
  { code: 'ISL-DERBY', name: 'Football Derby', description: 'A sold-out rivalry, now with extra seats.', venue: 'Salt Lake Stadium, Kolkata', category: 'sports', daysAhead: 18, hour: 19, price: 350, seatsAvailable: 2000 },
];

async function upsertUser(name: string, credentials: Credentials, role: UserRole): Promise<void> {
  const email = credentials.email.trim().toLowerCase();
  await UserModel.updateOne(
    { email },
    { $set: { name, role, passwordHash: await hashPassword(credentials.password) } },
    { upsert: true },
  );
}

/**
 * Creates the admin account, a demo user and sample events. Safe to run more
 * than once: users are matched by email and events by code.
 */
export async function seedDatabase(options: SeedOptions): Promise<{ users: number; events: number }> {
  const now = options.now ?? new Date();
  await upsertUser('Admin', options.admin, 'admin');
  await upsertUser('Demo User', options.demoUser, 'user');

  for (const sample of SAMPLE_EVENTS) {
    const { daysAhead, hour, ...fields } = sample;
    const dateTime = new Date(now);
    dateTime.setDate(dateTime.getDate() + daysAhead);
    dateTime.setHours(hour, 0, 0, 0);
    await EventModel.updateOne({ code: sample.code }, { $set: { ...fields, dateTime } }, { upsert: true });
  }

  return { users: 2, events: SAMPLE_EVENTS.length };
}
