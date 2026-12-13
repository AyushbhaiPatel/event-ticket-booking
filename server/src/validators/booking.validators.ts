import { z } from 'zod';
import { positiveInteger } from './common.validators';

export const bookTicketsSchema = z.object({ tickets: positiveInteger('Tickets') });

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
