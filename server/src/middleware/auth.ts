import type { RequestHandler } from 'express';
import type { UserRole } from '../models/user.model';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import { verifyToken } from '../utils/token';

export interface AuthContext {
  userId: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by `authenticate` for every request that carries a valid JWT. */
      auth?: AuthContext;
    }
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new UnauthorizedError('Authentication required: send a Bearer token'));
    return;
  }
  try {
    const payload = verifyToken(header.slice('Bearer '.length).trim());
    req.auth = { userId: payload.sub, role: payload.role };
    next();
  } catch (error) {
    next(error);
  }
};

/** Restricts a route to users with the given role. Must run after `authenticate`. */
export function requireRole(role: UserRole): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(new UnauthorizedError());
      return;
    }
    if (req.auth.role !== role) {
      next(new ForbiddenError(`Only ${role}s can perform this action`, `${role.toUpperCase()}_ONLY`));
      return;
    }
    next();
  };
}
