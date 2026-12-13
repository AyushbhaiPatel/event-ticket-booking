import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'festival',
  'workshop',
  'other',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

const eventSchema = new Schema(
  {
    /** Human-friendly unique identifier, stored upper-case so uniqueness is case-insensitive. */
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    dateTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

eventSchema.index({ dateTime: 1 });

export type Event = InferSchemaType<typeof eventSchema>;
export type EventDocument = HydratedDocument<Event>;
export const EventModel = model('Event', eventSchema);
