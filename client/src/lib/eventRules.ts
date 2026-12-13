import type { Booking, EventItem } from '../api/types';

/** Largest quantity offered in the ticket picker, regardless of venue size. */
export const MAX_TICKETS_PER_BOOKING = 10;

export type Availability =
  | { bookable: true; maxTickets: number }
  | { bookable: false; reason: 'sold-out' | 'started'; maxTickets: 0 };

/** Mirrors the server rules so the UI can disable booking before a request is made. */
export function getBookingAvailability(event: EventItem, now: Date = new Date()): Availability {
  if (new Date(event.dateTime).getTime() <= now.getTime()) {
    return { bookable: false, reason: 'started', maxTickets: 0 };
  }
  if (event.seatsAvailable <= 0) {
    return { bookable: false, reason: 'sold-out', maxTickets: 0 };
  }
  return { bookable: true, maxTickets: Math.min(event.seatsAvailable, MAX_TICKETS_PER_BOOKING) };
}

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancelBooking(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === 'confirmed' && new Date(booking.event.dateTime).getTime() > now.getTime();
}
