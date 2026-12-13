import { isValidObjectId } from 'mongoose';
import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().refine((value) => isValidObjectId(value), 'Id must be a valid identifier'),
});

/** A strictly positive whole number; strings like "10" are rejected on purpose. */
export const positiveInteger = (label: string) =>
  z
    .number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`);
