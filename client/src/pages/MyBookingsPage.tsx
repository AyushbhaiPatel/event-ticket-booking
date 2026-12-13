import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/bookings';
import type { Booking } from '../api/types';
import { BookingCard } from '../components/BookingCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { errorMessage } from '../lib/errors';
import { formatPrice, pluralize } from '../lib/format';

export function MyBookingsPage() {
  const { notify } = useToast();
  const { data: bookings, setData: setBookings, loading, error } = useAsyncData<Booking[]>(bookingsApi.mine, []);
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const spent = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);

  const cancel = async () => {
    if (!toCancel) return;
    try {
      const updated = await bookingsApi.cancel(toCancel.id);
      setBookings((current) => current.map((b) => (b.id === updated.id ? updated : b)));
      notify(`Booking cancelled. ${pluralize(updated.tickets, 'ticket')} released.`);
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setToCancel(null);
    }
  };

  return (
    <div>
      <PageHeader title="My bookings" subtitle="Every ticket you've booked, newest first." />

      {!loading && bookings.length > 0 ? (
        <div className="mb-6 grid grid-cols-3 gap-3">
          {[
            ['Active bookings', String(confirmed.length)],
            ['Tickets held', String(confirmed.reduce((sum, b) => sum + b.tickets, 0))],
            ['Total spent', formatPrice(spent)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 sm:text-2xl">{value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {error ? <Alert message={error} /> : null}
      {loading ? (
        <Spinner label="Loading your bookings" />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon="🎟️"
          title="No bookings yet"
          message="When you book tickets they show up here, ready to manage."
          action={
            <Link to="/" className="font-semibold text-indigo-600 hover:text-indigo-500">
              Browse events →
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={() => setToCancel(booking)} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="Cancel this booking?"
        message={
          toCancel
            ? `Your ${pluralize(toCancel.tickets, 'ticket')} for ${toCancel.event.name} will be released for others to book. This can't be undone.`
            : ''
        }
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep booking"
        onConfirm={cancel}
        onClose={() => setToCancel(null)}
      />
    </div>
  );
}
