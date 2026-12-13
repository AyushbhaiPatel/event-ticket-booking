import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { EVENT_CATEGORIES } from './event.model';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/**
 * Copy of the event's identifying details at booking time, so a booking stays
 * readable even if the event is later renamed or deleted.
 */
const eventSnapshotSchema = new Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    dateTime: { type: Date, required: true },
  },
  { _id: false },
);

const bookingSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  eventSnapshot: { type: eventSnapshotSchema, required: true },
  tickets: { type: Number, required: true, min: 1 },
  /** Ticket price at the moment of booking; later price changes never affect it. */
  unitPrice: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  status: { type: String, enum: BOOKING_STATUSES, default: 'confirmed', required: true },
  bookedAt: { type: Date, required: true, default: () => new Date() },
  cancelledAt: { type: Date, default: null },
});

export type Booking = InferSchemaType<typeof bookingSchema>;
export type BookingDocument = HydratedDocument<Booking>;
export const BookingModel = model('Booking', bookingSchema);
