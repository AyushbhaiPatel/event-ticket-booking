import { z } from 'zod';
import { EVENT_CATEGORIES } from '../models/event.model';
import { positiveInteger } from './common.validators';

const code = z
  .string({ required_error: 'Event code is required' })
  .trim()
  .min(2, 'Event code must be at least 2 characters')
  .max(30)
  .regex(/^[A-Za-z0-9-_]+$/, 'Event code may only contain letters, numbers, "-" and "_"')
  .transform((value) => value.toUpperCase());

const dateTime = z.coerce
  .date({ errorMap: () => ({ message: 'Date and time must be a valid ISO date' }) })
  .refine((date) => date.getTime() > Date.now(), 'Date and time must be in the future');

const eventFields = {
  code,
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required').max(120),
  description: z.string().trim().max(2000).optional(),
  venue: z.string({ required_error: 'Venue is required' }).trim().min(1, 'Venue is required').max(160),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({ message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  }),
  dateTime,
  price: z
    .number({ required_error: 'Price is required', invalid_type_error: 'Price must be a number' })
    .min(0, 'Price cannot be negative'),
};

export const createEventSchema = z.object({
  ...eventFields,
  seatsAvailable: z
    .number({ required_error: 'Seats available is required', invalid_type_error: 'Seats available must be a number' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

/** Seats are deliberately excluded: they only change through bookings and add-seats. */
export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .strict('Unknown field. Seats can only be changed with add-seats')
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({ seats: positiveInteger('Seats') });

export const listEventsQuerySchema = z.object({
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

const optionalText = z.string().trim().max(120).optional().transform((value) => value || undefined);
const optionalPrice = (label: string) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .optional();
const optionalDate = (label: string) =>
  z.coerce.date({ errorMap: () => ({ message: `${label} must be a valid date` }) }).optional();

export const searchEventsQuerySchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: z
      .enum(EVENT_CATEGORIES, {
        errorMap: () => ({ message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
      })
      .optional(),
    from: optionalDate('From date'),
    to: optionalDate('To date'),
    minPrice: optionalPrice('Minimum price'),
    maxPrice: optionalPrice('Maximum price'),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, {
    message: 'From date must be before To date',
    path: ['from'],
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'Minimum price must not exceed maximum price',
    path: ['minPrice'],
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
