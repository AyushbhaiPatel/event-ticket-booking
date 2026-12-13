import type { UserDocument, UserRole } from '../models/user.model';
import type { UserRepository } from '../repositories/user.repository';
import { ConflictError, UnauthorizedError } from '../utils/errors';
import { hashPassword, verifyPassword } from '../utils/password';
import { signToken } from '../utils/token';
import type { LoginInput, RegisterInput } from '../validators/auth.validators';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Registration and login. Public sign-ups always get the "user" role. */
export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    if (await this.users.findByEmail(input.email)) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_ALREADY_REGISTERED');
    }
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: 'user',
    });
    return this.issue(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email);
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    return this.issue(user);
  }

  private issue(user: UserDocument): AuthResult {
    return { token: signToken({ sub: user.id, role: user.role }), user: toPublicUser(user) };
  }
}
