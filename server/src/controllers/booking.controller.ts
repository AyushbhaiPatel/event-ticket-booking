import type { RequestHandler } from 'express';
import type { BookingService } from '../services/booking.service';

export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book: RequestHandler = async (req, res) => {
    const booking = await this.bookings.book(req.auth!.userId, res.locals.params.id, res.locals.body.tickets);
    res.status(201).json({ booking });
  };

  listMine: RequestHandler = async (req, res) => {
    res.json({ bookings: await this.bookings.listForUser(req.auth!.userId) });
  };

  cancel: RequestHandler = async (req, res) => {
    res.json({ booking: await this.bookings.cancel(req.auth!.userId, res.locals.params.id) });
  };
}
