import type { FilterQuery } from 'mongoose';
import type { Event, EventCategory, EventDocument } from '../models/event.model';
import type { BookingRepository } from '../repositories/booking.repository';
import type { EventRepository } from '../repositories/event.repository';
import { ConflictError, NotFoundError } from '../utils/errors';
import { isDuplicateKeyError } from '../utils/mongo-errors';
import { escapeRegex } from '../utils/regex';
import type { CreateEventInput, SearchEventsQuery, UpdateEventInput } from '../validators/event.validators';

export interface EventDto {
  id: string;
  code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(event: EventDocument): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    description: event.description ?? '',
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    price: event.price,
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export const eventNotFound = () => new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
const duplicateCode = (code: string) =>
  new ConflictError(`An event with code "${code}" already exists`, 'DUPLICATE_EVENT_CODE');

/** The pre-check can lose a race; the unique index is the final word on duplicate codes. */
const rethrowDuplicate =
  (code = '') =>
  (error: unknown): never => {
    throw isDuplicateKeyError(error) ? duplicateCode(code) : error;
  };

/** Event catalogue management. Times come from an injectable clock for testability. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async listUpcoming(includePast = false): Promise<EventDto[]> {
    const filter = includePast ? {} : { dateTime: { $gt: this.now() } };
    return (await this.events.find(filter)).map(toEventDto);
  }

  /** Searches upcoming events only: events that already started are never offered. */
  async search(query: SearchEventsQuery): Promise<EventDto[]> {
    const now = this.now();
    const from = query.from && query.from > now ? query.from : now;
    const filter: FilterQuery<Event> = { dateTime: { $gt: now, $gte: from, ...(query.to && { $lte: query.to }) } };

    if (query.name) filter.name = { $regex: escapeRegex(query.name), $options: 'i' };
    if (query.venue) filter.venue = { $regex: escapeRegex(query.venue), $options: 'i' };
    if (query.category) filter.category = query.category;
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {
        ...(query.minPrice !== undefined && { $gte: query.minPrice }),
        ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
      };
    }

    return (await this.events.find(filter)).map(toEventDto);
  }

  async getById(id: string): Promise<EventDto> {
    const event = await this.events.findById(id);
    if (!event) throw eventNotFound();
    return toEventDto(event);
  }

  async create(input: CreateEventInput): Promise<EventDto> {
    if (await this.events.findByCode(input.code)) throw duplicateCode(input.code);
    const event = await this.events.create(input).catch(rethrowDuplicate(input.code));
    return toEventDto(event);
  }

  async update(id: string, input: UpdateEventInput): Promise<EventDto> {
    if (input.code) {
      const holder = await this.events.findByCode(input.code);
      if (holder && holder.id !== id) throw duplicateCode(input.code);
    }
    const event = await this.events.update(id, input).catch(rethrowDuplicate(input.code));
    if (!event) throw eventNotFound();
    return toEventDto(event);
  }

  /** Deletes an event and cancels its confirmed bookings so no tickets dangle. */
  async delete(id: string): Promise<void> {
    if (!(await this.events.delete(id))) throw eventNotFound();
    await this.bookings.cancelAllForEvent(id, this.now());
  }

  async addSeats(id: string, seats: number): Promise<EventDto> {
    const event = await this.events.incrementSeats(id, seats);
    if (!event) throw eventNotFound();
    return toEventDto(event);
  }
}
