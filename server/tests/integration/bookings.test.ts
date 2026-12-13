import request from 'supertest';
import { createApp } from '../../src/app';
import { BookingModel } from '../../src/models/booking.model';
import { EventModel } from '../../src/models/event.model';
import { useTestDatabase } from '../helpers/db';
import { createUserWithToken, daysFromNow, eventPayload } from '../helpers/factories';

useTestDatabase();

const app = createApp();
let alice: Awaited<ReturnType<typeof createUserWithToken>>;
let bob: Awaited<ReturnType<typeof createUserWithToken>>;
let admin: Awaited<ReturnType<typeof createUserWithToken>>;

beforeEach(async () => {
  [alice, bob, admin] = await Promise.all([
    createUserWithToken('user'),
    createUserWithToken('user'),
    createUserWithToken('admin'),
  ]);
});

function makeEvent(overrides: Record<string, unknown> = {}) {
  return EventModel.create(eventPayload({ price: 499, seatsAvailable: 100, ...overrides }));
}

const seatsOf = async (id: string) => (await EventModel.findById(id))!.seatsAvailable;
const book = (eventId: string, auth: string, body: unknown) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body as object);
const cancel = (bookingId: string, auth: string) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', auth);

describe('POST /api/events/:id/book', () => {
  it('requires authentication', async () => {
    const event = await makeEvent();

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  it('books tickets, stores the booking record and decreases seats', async () => {
    const event = await makeEvent();

    const res = await book(event.id, alice.auth, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toEqual({
      id: expect.any(String),
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime.toISOString(),
      },
      tickets: 2,
      unitPrice: 499,
      totalPrice: 998,
      status: 'confirmed',
      bookedAt: expect.any(String),
      cancelledAt: null,
    });
    expect(await seatsOf(event.id)).toBe(98);

    const stored = await BookingModel.findById(res.body.booking.id);
    expect(stored).toMatchObject({ tickets: 2, totalPrice: 998, status: 'confirmed' });
    expect(stored!.user.toString()).toBe(alice.user.id);
    expect(stored!.event.toString()).toBe(event.id);
  });

  it('allows booking every remaining seat', async () => {
    const event = await makeEvent({ seatsAvailable: 3 });

    const res = await book(event.id, alice.auth, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -2 }],
    ['fractional', { tickets: 1.5 }],
    ['a numeric string', { tickets: '2' }],
    ['missing', {}],
  ])('rejects a %s ticket count and leaves seats unchanged', async (_label, body) => {
    const event = await makeEvent({ seatsAvailable: 10 });

    const res = await book(event.id, alice.auth, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toMatch(/tickets/i);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it('rejects requests for more tickets than seats available', async () => {
    const event = await makeEvent({ seatsAvailable: 3 });

    const res = await book(event.id, alice.auth, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: 'INSUFFICIENT_SEATS', message: 'Only 3 seats are available' });
    expect(await seatsOf(event.id)).toBe(3);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it('reports a sold out event clearly', async () => {
    const event = await makeEvent({ seatsAvailable: 0 });

    const res = await book(event.id, alice.auth, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: 'SOLD_OUT', message: 'This event is sold out' });
  });

  it('rejects booking an event that has already started', async () => {
    const event = await makeEvent({ dateTime: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(event.id, alice.auth, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book('65a000000000000000000000', alice.auth, { tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('never oversells under concurrent bookings', async () => {
    const event = await makeEvent({ seatsAvailable: 5 });

    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) => book(event.id, i % 2 ? alice.auth : bob.auth, { tickets: 1 })),
    );

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(7);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await BookingModel.countDocuments({ status: 'confirmed' })).toBe(5);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only the current user\'s bookings, newest first', async () => {
    const first = await makeEvent({ code: 'FIRST' });
    const second = await makeEvent({ code: 'SECOND' });
    await book(first.id, alice.auth, { tickets: 1 });
    await book(second.id, alice.auth, { tickets: 2 });
    await book(first.id, bob.auth, { tickets: 3 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { event: { code: string } }) => b.event.code)).toEqual(['SECOND', 'FIRST']);
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const event = await makeEvent({ price: 200 });
    await book(event.id, alice.auth, { tickets: 2 });
    await EventModel.findByIdAndUpdate(event.id, { price: 999 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);

    expect(res.body.bookings[0]).toMatchObject({ unitPrice: 200, totalPrice: 400 });
  });

  it('still shows bookings whose event was deleted', async () => {
    const event = await makeEvent({ code: 'GONE' });
    await book(event.id, alice.auth, { tickets: 1 });
    await request(app).delete(`/api/events/${event.id}`).set('Authorization', admin.auth);

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);

    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].event.code).toBe('GONE');
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  async function bookedEvent(tickets = 2, overrides: Record<string, unknown> = {}) {
    const event = await makeEvent({ seatsAvailable: 10, ...overrides });
    const res = await book(event.id, alice.auth, { tickets });
    return { event, bookingId: res.body.booking.id as string };
  }

  it('cancels the booking and returns its tickets to the event', async () => {
    const { event, bookingId } = await bookedEvent(3);
    expect(await seatsOf(event.id)).toBe(7);

    const res = await cancel(bookingId, alice.auth);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: bookingId, status: 'cancelled', cancelledAt: expect.any(String) });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('only lets the user who made the booking cancel it', async () => {
    const { event, bookingId } = await bookedEvent();

    for (const other of [bob, admin]) {
      const res = await cancel(bookingId, other.auth);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('NOT_BOOKING_OWNER');
    }
    expect((await BookingModel.findById(bookingId))!.status).toBe('confirmed');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('cannot cancel the same booking twice', async () => {
    const { event, bookingId } = await bookedEvent();
    await cancel(bookingId, alice.auth);

    const res = await cancel(bookingId, alice.auth);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('restores seats only once when two cancellations race', async () => {
    const { event, bookingId } = await bookedEvent(4);

    const results = await Promise.all([cancel(bookingId, alice.auth), cancel(bookingId, alice.auth)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    const { event, bookingId } = await bookedEvent();
    await EventModel.findByIdAndUpdate(event.id, { dateTime: daysFromNow(-1) });

    const res = await cancel(bookingId, alice.auth);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect((await BookingModel.findById(bookingId))!.status).toBe('confirmed');
  });

  it('returns 404 for an unknown booking and 400 for a malformed id', async () => {
    expect((await cancel('65a000000000000000000000', alice.auth)).body.error.code).toBe('BOOKING_NOT_FOUND');
    expect((await cancel('nope', alice.auth)).status).toBe(400);
  });
});

describe('deleting an event with bookings', () => {
  it('cancels its confirmed bookings so nobody holds tickets to a deleted event', async () => {
    const event = await makeEvent();
    const res = await book(event.id, alice.auth, { tickets: 2 });

    await request(app).delete(`/api/events/${event.id}`).set('Authorization', admin.auth);

    expect((await BookingModel.findById(res.body.booking.id))!.status).toBe('cancelled');
  });
});
