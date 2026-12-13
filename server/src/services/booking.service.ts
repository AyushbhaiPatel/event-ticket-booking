import { Types } from 'mongoose';
import type { BookingDocument, BookingStatus } from '../models/booking.model';
import type { EventCategory } from '../models/event.model';
import type { BookingRepository } from '../repositories/booking.repository';
import type { EventRepository } from '../repositories/event.repository';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { eventNotFound } from './event.service';

export interface BookingDto {
  id: string;
  event: { id: string; code: string; name: string; venue: string; category: EventCategory; dateTime: string };
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export function toBookingDto(booking: BookingDocument): BookingDto {
  const snapshot = booking.eventSnapshot;
  return {
    id: booking.id,
    event: {
      id: booking.event.toString(),
      code: snapshot.code,
      name: snapshot.name,
      venue: snapshot.venue,
      category: snapshot.category,
      dateTime: snapshot.dateTime.toISOString(),
    },
    tickets: booking.tickets,
    unitPrice: booking.unitPrice,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
  };
}

const eventStarted = (action: string) =>
  new ConflictError(`This event has already started and can no longer be ${action}`, 'EVENT_ALREADY_STARTED');

/**
 * Booking and cancellation. Seat counts only ever change through atomic
 * conditional updates, so the rules hold even under concurrent requests.
 */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<BookingDto> {
    const now = this.now();
    const event = await this.events.reserveSeats(eventId, tickets, now);
    if (!event) {
      throw await this.explainRejectedBooking(eventId, now);
    }

    try {
      const booking = await this.bookings.create({
        user: new Types.ObjectId(userId),
        event: event._id,
        eventSnapshot: {
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          dateTime: event.dateTime,
        },
        tickets,
        unitPrice: event.price,
        totalPrice: event.price * tickets,
      });
      return toBookingDto(booking);
    } catch (error) {
      await this.events.incrementSeats(eventId, tickets);
      throw error;
    }
  }

  async listForUser(userId: string): Promise<BookingDto[]> {
    return (await this.bookings.findByUser(userId)).map(toBookingDto);
  }

  async cancel(userId: string, bookingId: string): Promise<BookingDto> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    if (booking.user.toString() !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it', 'NOT_BOOKING_OWNER');
    }
    if (booking.status === 'cancelled') throw alreadyCancelled();

    const now = this.now();
    const event = await this.events.findById(booking.event.toString());
    if (!event) throw eventNotFound();
    if (event.dateTime <= now) throw eventStarted('cancelled');

    const cancelled = await this.bookings.markCancelled(bookingId, now);
    if (!cancelled) throw alreadyCancelled();
    await this.events.incrementSeats(event.id, cancelled.tickets);
    return toBookingDto(cancelled);
  }

  /** Works out which rule an atomic reservation failed on, to give a precise error. */
  private async explainRejectedBooking(eventId: string, now: Date): Promise<Error> {
    const event = await this.events.findById(eventId);
    if (!event) return eventNotFound();
    if (event.dateTime <= now) return eventStarted('booked');
    if (event.seatsAvailable === 0) return new ConflictError('This event is sold out', 'SOLD_OUT');
    const seatWord = event.seatsAvailable === 1 ? 'seat is' : 'seats are';
    return new ConflictError(`Only ${event.seatsAvailable} ${seatWord} available`, 'INSUFFICIENT_SEATS');
  }
}

const alreadyCancelled = () => new ConflictError('This booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
