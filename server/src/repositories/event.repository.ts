import type { FilterQuery } from 'mongoose';
import { EventModel, type Event, type EventDocument } from '../models/event.model';
import type { CreateEventInput, UpdateEventInput } from '../validators/event.validators';

/** Data access for events, including the atomic seat counter updates. */
export class EventRepository {
  find(filter: FilterQuery<Event>): Promise<EventDocument[]> {
    return EventModel.find(filter).sort({ dateTime: 1 }).exec();
  }

  findById(id: string): Promise<EventDocument | null> {
    return EventModel.findById(id).exec();
  }

  findByCode(code: string): Promise<EventDocument | null> {
    return EventModel.findOne({ code: code.toUpperCase() }).exec();
  }

  create(data: CreateEventInput): Promise<EventDocument> {
    return EventModel.create(data);
  }

  update(id: string, data: UpdateEventInput): Promise<EventDocument | null> {
    return EventModel.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec();
  }

  delete(id: string): Promise<EventDocument | null> {
    return EventModel.findByIdAndDelete(id).exec();
  }

  incrementSeats(id: string, seats: number): Promise<EventDocument | null> {
    return EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { new: true }).exec();
  }
}
