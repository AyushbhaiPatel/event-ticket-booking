import type { RequestHandler } from 'express';
import type { AuthService } from '../services/auth.service';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register: RequestHandler = async (_req, res) => {
    res.status(201).json(await this.auth.register(res.locals.body));
  };

  login: RequestHandler = async (_req, res) => {
    res.json(await this.auth.login(res.locals.body));
  };
}
