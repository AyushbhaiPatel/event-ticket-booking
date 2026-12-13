import { useId, useState } from 'react';
import type { EventItem } from '../api/types';
import { getBookingAvailability } from '../lib/eventRules';
import { formatPrice, pluralize } from '../lib/format';
import { Button } from './ui/Button';

interface BookingControlProps {
  event: EventItem;
  onBook: (tickets: number) => Promise<void>;
  /** Injected for tests; defaults to the current time. */
  now?: Date;
}

/** Ticket quantity picker plus the Book button, disabled when the event cannot be booked. */
export function BookingControl({ event, onBook, now }: BookingControlProps) {
  const selectId = useId();
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const availability = getBookingAvailability(event, now);

  if (!availability.bookable) {
    return (
      <Button className="w-full" disabled>
        {availability.reason === 'sold-out' ? 'Sold out' : 'Event started'}
      </Button>
    );
  }

  const quantity = Math.min(tickets, availability.maxTickets);

  const submit = async () => {
    setSubmitting(true);
    try {
      await onBook(quantity);
      setTickets(1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-end gap-2">
      <div className="w-20 shrink-0">
        <label htmlFor={selectId} className="mb-1 block text-xs font-medium text-slate-500">
          Tickets
        </label>
        <select
          id={selectId}
          value={quantity}
          disabled={submitting}
          onChange={(e) => setTickets(Number(e.target.value))}
          className="block w-full rounded-xl border-0 bg-white py-2.5 pl-3 pr-7 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500"
        >
          {Array.from({ length: availability.maxTickets }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <Button className="flex-1" onClick={submit} disabled={submitting}>
        {submitting ? 'Booking…' : `Book ${pluralize(quantity, 'ticket')} · ${formatPrice(event.price * quantity)}`}
      </Button>
    </div>
  );
}
