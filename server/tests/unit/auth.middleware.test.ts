import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate, requireRole } from '../../src/middleware/auth';
import { AppError } from '../../src/utils/errors';
import { signToken } from '../../src/utils/token';

function run(middleware: (req: Request, res: Response, next: NextFunction) => void, req: Partial<Request>) {
  const next = jest.fn();
  middleware(req as Request, {} as Response, next);
  return { next, error: next.mock.calls[0]?.[0] as AppError | undefined };
}

const withHeader = (authorization?: string): Partial<Request> => ({ headers: { authorization } });

describe('authenticate middleware', () => {
  it('rejects requests without a bearer token', () => {
    const { error } = run(authenticate, withHeader(undefined));

    expect(error).toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' });
  });

  it('rejects a non-bearer authorization scheme', () => {
    const { error } = run(authenticate, withHeader('Basic abc'));

    expect(error).toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' });
  });

  it('rejects a tampered token', () => {
    const { error } = run(authenticate, withHeader('Bearer not.a.token'));

    expect(error).toMatchObject({ statusCode: 401, code: 'INVALID_TOKEN' });
  });

  it('rejects an expired token with a dedicated code', () => {
    const expired = jwt.sign({ role: 'user', exp: Math.floor(Date.now() / 1000) - 10 }, process.env.JWT_SECRET as string, {
      subject: 'u1',
    });

    const { error } = run(authenticate, withHeader(`Bearer ${expired}`));

    expect(error).toMatchObject({ statusCode: 401, code: 'TOKEN_EXPIRED' });
  });

  it('attaches the authenticated user to the request for a valid token', () => {
    const req = withHeader(`Bearer ${signToken({ sub: 'user-123', role: 'admin' })}`);

    const { next, error } = run(authenticate, req);

    expect(error).toBeUndefined();
    expect(next).toHaveBeenCalledWith();
    expect((req as Request).auth).toEqual({ userId: 'user-123', role: 'admin' });
  });
});

describe('requireRole middleware', () => {
  it('lets users with the required role through', () => {
    const { next, error } = run(requireRole('admin'), { auth: { userId: 'u', role: 'admin' } });

    expect(error).toBeUndefined();
    expect(next).toHaveBeenCalledWith();
  });

  it('blocks users without the required role with a 403', () => {
    const { error } = run(requireRole('admin'), { auth: { userId: 'u', role: 'user' } });

    expect(error).toMatchObject({ statusCode: 403, code: 'ADMIN_ONLY' });
  });

  it('treats a missing authentication context as 401', () => {
    const { error } = run(requireRole('admin'), {});

    expect(error).toMatchObject({ statusCode: 401 });
  });
});
