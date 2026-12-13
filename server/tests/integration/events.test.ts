import request from 'supertest';
import { createApp } from '../../src/app';
import { EventModel } from '../../src/models/event.model';
import { useTestDatabase } from '../helpers/db';
import { createUserWithToken, daysFromNow, eventPayload } from '../helpers/factories';

useTestDatabase();

const app = createApp();
let adminAuth: string;
let userAuth: string;

beforeEach(async () => {
  adminAuth = (await createUserWithToken('admin')).auth;
  userAuth = (await createUserWithToken('user')).auth;
});

async function createEvent(overrides: Record<string, unknown> = {}) {
  const res = await request(app).post('/api/events').set('Authorization', adminAuth).send(eventPayload(overrides));
  expect(res.status).toBe(201);
  return res.body.event;
}

describe('authentication on event routes', () => {
  it.each([
    ['get', '/api/events'],
    ['get', '/api/events/search'],
    ['post', '/api/events'],
  ] as const)('%s %s requires a token', async (method, path) => {
    const res = await request(app)[method](path);

    expect(res.status).toBe(401);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event and returns it', async () => {
    const payload = eventPayload({ code: 'rock-2027' });

    const res = await request(app).post('/api/events').set('Authorization', adminAuth).send(payload);

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({
      id: expect.any(String),
      code: 'ROCK-2027',
      name: payload.name,
      description: payload.description,
      venue: payload.venue,
      category: 'concert',
      dateTime: payload.dateTime,
      price: 499,
      seatsAvailable: 100,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('forbids regular users from creating events', async () => {
    const res = await request(app).post('/api/events').set('Authorization', userAuth).send(eventPayload());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ADMIN_ONLY');
  });

  it('rejects a duplicate event code (case-insensitive) with a clear error', async () => {
    await createEvent({ code: 'JAZZ-01' });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(eventPayload({ code: 'jazz-01' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'DUPLICATE_EVENT_CODE',
      message: 'An event with code "JAZZ-01" already exists',
    });
    expect(await EventModel.countDocuments()).toBe(1);
  });

  it.each([
    ['missing name', { name: undefined }, 'name'],
    ['unknown category', { category: 'circus' }, 'category'],
    ['negative price', { price: -1 }, 'price'],
    ['fractional seats', { seatsAvailable: 10.5 }, 'seatsAvailable'],
    ['negative seats', { seatsAvailable: -3 }, 'seatsAvailable'],
    ['invalid date', { dateTime: 'tomorrow-ish' }, 'dateTime'],
    ['date in the past', { dateTime: daysFromNow(-1).toISOString() }, 'dateTime'],
  ])('rejects %s', async (_label, overrides, field) => {
    const res = await request(app).post('/api/events').set('Authorization', adminAuth).send(eventPayload(overrides));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', dateTime: daysFromNow(30).toISOString() });
    await createEvent({ code: 'SOON', dateTime: daysFromNow(2).toISOString() });
    await EventModel.create({ ...eventPayload({ code: 'PAST' }), dateTime: daysFromNow(-2) });

    const res = await request(app).get('/api/events').set('Authorization', userAuth);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('lets admins include past events for management screens', async () => {
    await createEvent({ code: 'FUTURE' });
    await EventModel.create({ ...eventPayload({ code: 'PAST' }), dateTime: daysFromNow(-2) });

    const res = await request(app).get('/api/events?includePast=true').set('Authorization', adminAuth);

    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['PAST', 'FUTURE']);
  });

  it('ignores includePast for regular users', async () => {
    await EventModel.create({ ...eventPayload({ code: 'PAST' }), dateTime: daysFromNow(-2) });

    const res = await request(app).get('/api/events?includePast=true').set('Authorization', userAuth);

    expect(res.body.events).toEqual([]);
  });
});

describe('GET /api/events/:id', () => {
  it('returns a single event', async () => {
    const event = await createEvent();

    const res = await request(app).get(`/api/events/${event.id}`).set('Authorization', userAuth);

    expect(res.status).toBe(200);
    expect(res.body.event.id).toBe(event.id);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get('/api/events/65a000000000000000000000').set('Authorization', userAuth);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/events/not-an-id').set('Authorization', userAuth);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update details partially', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ name: 'Renamed', price: 750 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id: event.id, name: 'Renamed', price: 750, venue: event.venue });
  });

  it('allows keeping the event its own code', async () => {
    const event = await createEvent({ code: 'KEEP-ME' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ code: 'keep-me', name: 'Still mine' });

    expect(res.status).toBe(200);
  });

  it('rejects changing the code to one used by another event', async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent({ code: 'MINE' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect((await EventModel.findById(event.id))?.code).toBe('MINE');
  });

  it('rejects an empty update', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', adminAuth).send({});

    expect(res.status).toBe(400);
  });

  it('does not allow seats to be overwritten (use add-seats instead)', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ seatsAvailable: 5 });

    expect(res.status).toBe(400);
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(100);
  });

  it('forbids regular users', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', userAuth).send({ name: 'x' });

    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .put('/api/events/65a000000000000000000000')
      .set('Authorization', adminAuth)
      .send({ name: 'x' });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', adminAuth);

    expect(res.status).toBe(204);
    expect(await EventModel.findById(event.id)).toBeNull();
  });

  it('forbids regular users', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', userAuth);

    expect(res.status).toBe(403);
    expect(await EventModel.findById(event.id)).not.toBeNull();
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).delete('/api/events/65a000000000000000000000').set('Authorization', adminAuth);

    expect(res.status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats to an event', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', adminAuth)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(60);
  });

  it.each([0, -5, 2.5, '10', null])('rejects an invalid seat count (%p) without changing seats', async (seats) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', adminAuth)
      .send({ seats });

    expect(res.status).toBe(400);
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('forbids regular users', async () => {
    const event = await createEvent();

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', userAuth)
      .send({ seats: 5 });

    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post('/api/events/65a000000000000000000000/add-seats')
      .set('Authorization', adminAuth)
      .send({ seats: 5 });

    expect(res.status).toBe(404);
  });
});
