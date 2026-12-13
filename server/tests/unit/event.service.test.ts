import type { BookingRepository } from '../../src/repositories/booking.repository';
import type { EventRepository } from '../../src/repositories/event.repository';
import { EventService } from '../../src/services/event.service';
import type { CreateEventInput } from '../../src/validators/event.validators';

const input: CreateEventInput = {
  code: 'RACE-1',
  name: 'Race',
  venue: 'Arena',
  category: 'sports',
  dateTime: new Date('2030-01-01T10:00:00Z'),
  price: 100,
  seatsAvailable: 10,
};

/** Simulates MongoDB's unique index firing when two admins save the same code at once. */
const bookingRepository = {} as BookingRepository;

const duplicateKeyError = Object.assign(new Error('E11000 duplicate key error'), { code: 11000 });

function repositoryStub(overrides: Partial<EventRepository>): EventRepository {
  return {
    find: jest.fn(),
    findById: jest.fn(),
    findByCode: jest.fn().mockResolvedValue(null),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    incrementSeats: jest.fn(),
    ...overrides,
  } as unknown as EventRepository;
}

describe('EventService unique code race conditions', () => {
  it('reports DUPLICATE_EVENT_CODE when the unique index rejects a create', async () => {
    const service = new EventService(repositoryStub({ create: jest.fn().mockRejectedValue(duplicateKeyError) }), bookingRepository);

    await expect(service.create(input)).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_EVENT_CODE' });
  });

  it('reports DUPLICATE_EVENT_CODE when the unique index rejects an update', async () => {
    const service = new EventService(repositoryStub({ update: jest.fn().mockRejectedValue(duplicateKeyError) }), bookingRepository);

    await expect(service.update('id', { code: 'RACE-1' })).rejects.toMatchObject({
      statusCode: 409,
      code: 'DUPLICATE_EVENT_CODE',
    });
  });

  it('does not swallow unrelated database errors', async () => {
    const boom = new Error('connection lost');
    const service = new EventService(repositoryStub({ create: jest.fn().mockRejectedValue(boom) }), bookingRepository);

    await expect(service.create(input)).rejects.toBe(boom);
  });
});

describe('EventService upcoming filter', () => {
  it('uses the injected clock to decide what is upcoming', async () => {
    const find = jest.fn().mockResolvedValue([]);
    const fixedNow = new Date('2030-06-01T00:00:00Z');
    const service = new EventService(repositoryStub({ find }), bookingRepository, () => fixedNow);

    await service.listUpcoming();

    expect(find).toHaveBeenCalledWith({ dateTime: { $gt: fixedNow } });
  });
});
