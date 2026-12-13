import { NOW, makeBooking, makeEvent } from '../test/fixtures';
import { canCancelBooking, getBookingAvailability } from './eventRules';

describe('getBookingAvailability', () => {
  it('is bookable when the event is in the future and has seats', () => {
    expect(getBookingAvailability(makeEvent({ seatsAvailable: 4 }), NOW)).toEqual({ bookable: true, maxTickets: 4 });
  });

  it('is not bookable when sold out', () => {
    expect(getBookingAvailability(makeEvent({ seatsAvailable: 0 }), NOW)).toEqual({
      bookable: false,
      reason: 'sold-out',
      maxTickets: 0,
    });
  });

  it('is not bookable once the event has started, even with seats left', () => {
    const event = makeEvent({ dateTime: NOW.toISOString(), seatsAvailable: 50 });

    expect(getBookingAvailability(event, NOW)).toEqual({ bookable: false, reason: 'started', maxTickets: 0 });
  });

  it('caps the ticket picker so huge venues stay usable', () => {
    expect(getBookingAvailability(makeEvent({ seatsAvailable: 5000 }), NOW).maxTickets).toBe(10);
  });
});

describe('canCancelBooking', () => {
  it('allows cancelling a confirmed booking before the event starts', () => {
    expect(canCancelBooking(makeBooking(), NOW)).toBe(true);
  });

  it('does not allow cancelling an already cancelled booking', () => {
    expect(canCancelBooking(makeBooking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    const booking = makeBooking();
    booking.event.dateTime = '2030-02-28T00:00:00.000Z';

    expect(canCancelBooking(booking, NOW)).toBe(false);
  });
});
