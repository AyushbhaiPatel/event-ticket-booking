import { Types } from 'mongoose';
import type { BookingRepository } from '../../src/repositories/booking.repository';
import type { EventRepository } from '../../src/repositories/event.repository';
import { BookingService } from '../../src/services/booking.service';

const now = new Date('2030-01-01T00:00:00Z');
const eventId = new Types.ObjectId().toString();
const userId = new Types.ObjectId().toString();

const event = {
  _id: new Types.ObjectId(eventId),
  id: eventId,
  code: 'UNIT-1',
  name: 'Unit Event',
  venue: 'Lab',
  category: 'conference',
  dateTime: new Date('2030-02-01T00:00:00Z'),
  price: 250,
  seatsAvailable: 8,
};

function setup(events: Partial<EventRepository>, bookings: Partial<BookingRepository>) {
  return new BookingService(bookings as BookingRepository, events as EventRepository, () => now);
}

describe('BookingService.book', () => {
  it('puts the reserved seats back if saving the booking fails', async () => {
    const incrementSeats = jest.fn().mockResolvedValue(event);
    const saveError = new Error('write failed');
    const service = setup(
      { reserveSeats: jest.fn().mockResolvedValue(event), incrementSeats },
      { create: jest.fn().mockRejectedValue(saveError) },
    );

    await expect(service.book(userId, eventId, 3)).rejects.toBe(saveError);
    expect(incrementSeats).toHaveBeenCalledWith(eventId, 3);
  });

  it('snapshots the price at booking time', async () => {
    const create = jest.fn().mockImplementation(async (data) => ({
      ...data,
      id: 'b1',
      status: 'confirmed',
      bookedAt: now,
      cancelledAt: null,
    }));
    const service = setup({ reserveSeats: jest.fn().mockResolvedValue(event) }, { create });

    const booking = await service.book(userId, eventId, 4);

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ tickets: 4, unitPrice: 250, totalPrice: 1000 }));
    expect(booking.totalPrice).toBe(1000);
  });

  it('uses singular wording when exactly one seat is left', async () => {
    const service = setup(
      {
        reserveSeats: jest.fn().mockResolvedValue(null),
        findById: jest.fn().mockResolvedValue({ ...event, seatsAvailable: 1 }),
      },
      {},
    );

    await expect(service.book(userId, eventId, 2)).rejects.toMatchObject({
      code: 'INSUFFICIENT_SEATS',
      message: 'Only 1 seat is available',
    });
  });
});

describe('BookingService.cancel', () => {
  const booking = {
    id: 'b1',
    user: new Types.ObjectId(userId),
    event: new Types.ObjectId(eventId),
    status: 'confirmed',
  };

  it('reports EVENT_NOT_FOUND when the event no longer exists', async () => {
    const service = setup(
      { findById: jest.fn().mockResolvedValue(null) },
      { findById: jest.fn().mockResolvedValue(booking) },
    );

    await expect(service.cancel(userId, 'b1')).rejects.toMatchObject({ code: 'EVENT_NOT_FOUND' });
  });

  it('treats losing the atomic cancel race as already cancelled and restores no seats', async () => {
    const incrementSeats = jest.fn();
    const service = setup(
      { findById: jest.fn().mockResolvedValue(event), incrementSeats },
      { findById: jest.fn().mockResolvedValue(booking), markCancelled: jest.fn().mockResolvedValue(null) },
    );

    await expect(service.cancel(userId, 'b1')).rejects.toMatchObject({ code: 'BOOKING_ALREADY_CANCELLED' });
    expect(incrementSeats).not.toHaveBeenCalled();
  });
});
