import type { Booking } from '../api/types';
import { CATEGORY_STYLES } from '../lib/categories';
import { canCancelBooking } from '../lib/eventRules';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { Button } from './ui/Button';

interface BookingCardProps {
  booking: Booking;
  onCancel: (bookingId: string) => void;
  now?: Date;
}

export function BookingCard({ booking, onCancel, now }: BookingCardProps) {
  const style = CATEGORY_STYLES[booking.event.category];
  const cancellable = canCancelBooking(booking, now);
  const cancelled = booking.status === 'cancelled';

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 sm:flex-row ${cancelled ? 'opacity-75' : ''}`}
    >
      <div
        className={`flex items-center justify-center bg-gradient-to-br ${style.gradient} px-6 py-4 text-4xl sm:w-28`}
        aria-hidden="true"
      >
        {style.emoji}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-bold text-slate-900">{booking.event.name}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cancelled ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}
            >
              {cancelled ? 'Cancelled' : 'Confirmed'}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {formatDateTime(booking.event.dateTime)} · {booking.event.venue}
          </p>
          <p className="text-xs text-slate-500">
            {pluralize(booking.tickets, 'ticket')} × {formatPrice(booking.unitPrice)} · booked {formatDateTime(booking.bookedAt)}
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
          <p className="text-lg font-extrabold text-slate-900">{formatPrice(booking.totalPrice)}</p>
          {cancellable ? (
            <Button variant="secondary" size="sm" onClick={() => onCancel(booking.id)} aria-label={`Cancel booking for ${booking.event.name}`}>
              Cancel booking
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
