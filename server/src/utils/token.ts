import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from '../config/env';
import type { UserRole } from '../models/user.model';
import { UnauthorizedError } from './errors';

export interface TokenPayload {
  sub: string;
  role: UserRole;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign({ role: payload.role }, config.JWT_SECRET, {
    subject: payload.sub,
    expiresIn: config.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/** Verifies a JWT and returns its claims, or throws a 401 with a clear reason. */
export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET) as jwt.JwtPayload;
    if (typeof decoded.sub !== 'string') {
      throw new UnauthorizedError('Invalid token', 'INVALID_TOKEN');
    }
    return { sub: decoded.sub, role: decoded.role as UserRole };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Your session has expired, please log in again', 'TOKEN_EXPIRED');
    }
    throw new UnauthorizedError('Invalid token', 'INVALID_TOKEN');
  }
}
