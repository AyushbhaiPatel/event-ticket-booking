import { useCallback, useState } from 'react';
import { eventsApi } from '../api/events';
import type { EventFilters as Filters, EventItem } from '../api/types';
import { EventCard } from '../components/EventCard';
import { EMPTY_FILTERS, EventFilters } from '../components/EventFilters';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { errorMessage } from '../lib/errors';
import { pluralize } from '../lib/format';

/** Dashboard: upcoming events with search/filter and inline booking. */
export function EventsPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const loader = useCallback(() => eventsApi.search(filters), [filters]);
  const { data: events, setData: setEvents, loading, error, reload } = useAsyncData<EventItem[]>(loader, []);

  const book = async (event: EventItem, tickets: number) => {
    try {
      const booking = await eventsApi.book(event.id, tickets);
      setEvents((current) =>
        current.map((e) => (e.id === event.id ? { ...e, seatsAvailable: e.seatsAvailable - tickets } : e)),
      );
      notify(`Booked ${pluralize(booking.tickets, 'ticket')} for ${event.name}. Enjoy the show!`);
    } catch (err) {
      notify(errorMessage(err), 'error');
      void reload();
    }
  };

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-purple-700 to-fuchsia-600 px-6 py-10 pb-20 text-white shadow-xl shadow-indigo-500/20 sm:px-10">
        <div className="relative z-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">Hi {user?.name?.split(' ')[0]} 👋</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">What are you seeing next?</h1>
          <p className="mt-3 text-indigo-100">Concerts, conferences, sport and theatre near you. Pick your seats and you're done.</p>
        </div>
        <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-24 right-40 h-60 w-60 rounded-full bg-pink-400/30 blur-3xl" />
      </section>

      <div className="relative z-10 -mt-20 px-2 sm:px-6">
        <EventFilters onSearch={setFilters} />
      </div>

      <section aria-labelledby="events-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="events-heading" className="text-xl font-bold text-slate-900">
            Upcoming events
          </h2>
          {!loading ? <p className="text-sm text-slate-500">{pluralize(events.length, 'event')}</p> : null}
        </div>
        {error ? <Alert message={error} /> : null}
        {loading ? (
          <Spinner label="Finding events" />
        ) : events.length === 0 ? (
          <EmptyState icon="🔍" title="No events match your search" message="Try a different name, widen the dates or reset the filters." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={book} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
