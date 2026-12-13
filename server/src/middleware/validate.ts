import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { ValidationError } from '../utils/errors';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Validates one part of the request against a zod schema. On success the parsed
 * (trimmed, coerced) value is stored on res.locals[part] for the controller.
 */
export function validate(schema: ZodTypeAny, part: RequestPart = 'body'): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || part,
        message: issue.message,
      }));
      next(new ValidationError(details[0]?.message ?? 'Invalid request', details));
      return;
    }
    res.locals[part] = result.data;
    next();
  };
}
