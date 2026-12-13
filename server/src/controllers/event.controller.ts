import type { RequestHandler } from 'express';
import type { EventService } from '../services/event.service';

export class EventController {
  constructor(private readonly events: EventService) {}

  list: RequestHandler = async (req, res) => {
    const includePast = req.auth?.role === 'admin' && res.locals.query.includePast;
    res.json({ events: await this.events.listUpcoming(includePast) });
  };

  search: RequestHandler = async (_req, res) => {
    res.json({ events: await this.events.search(res.locals.query) });
  };

  getById: RequestHandler = async (_req, res) => {
    res.json({ event: await this.events.getById(res.locals.params.id) });
  };

  create: RequestHandler = async (_req, res) => {
    res.status(201).json({ event: await this.events.create(res.locals.body) });
  };

  update: RequestHandler = async (_req, res) => {
    res.json({ event: await this.events.update(res.locals.params.id, res.locals.body) });
  };

  delete: RequestHandler = async (_req, res) => {
    await this.events.delete(res.locals.params.id);
    res.status(204).end();
  };

  addSeats: RequestHandler = async (_req, res) => {
    res.json({ event: await this.events.addSeats(res.locals.params.id, res.locals.body.seats) });
  };
}
