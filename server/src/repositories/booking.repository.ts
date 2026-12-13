import { BookingModel, type Booking, type BookingDocument } from '../models/booking.model';

export type CreateBookingData = Pick<Booking, 'user' | 'event' | 'eventSnapshot' | 'tickets' | 'unitPrice' | 'totalPrice'>;

export class BookingRepository {
  create(data: CreateBookingData): Promise<BookingDocument> {
    return BookingModel.create(data);
  }

  findById(id: string): Promise<BookingDocument | null> {
    return BookingModel.findById(id).exec();
  }

  findByUser(userId: string): Promise<BookingDocument[]> {
    return BookingModel.find({ user: userId }).sort({ bookedAt: -1, _id: -1 }).exec();
  }

  /**
   * Flips a booking from confirmed to cancelled in one atomic step. Returns null
   * if it was not confirmed any more, so concurrent cancels can't both win.
   */
  markCancelled(id: string, at: Date): Promise<BookingDocument | null> {
    return BookingModel.findOneAndUpdate(
      { _id: id, status: 'confirmed' },
      { $set: { status: 'cancelled', cancelledAt: at } },
      { new: true },
    ).exec();
  }

  async cancelAllForEvent(eventId: string, at: Date): Promise<void> {
    await BookingModel.updateMany({ event: eventId, status: 'confirmed' }, { $set: { status: 'cancelled', cancelledAt: at } });
  }

  async deleteById(id: string): Promise<void> {
    await BookingModel.findByIdAndDelete(id);
  }
}
