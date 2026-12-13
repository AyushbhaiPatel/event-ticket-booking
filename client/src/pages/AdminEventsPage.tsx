import { useCallback, useState } from 'react';
import { eventsApi } from '../api/events';
import type { EventInput, EventItem, EventUpdate } from '../api/types';
import { AddSeatsForm } from '../components/AddSeatsForm';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventForm } from '../components/EventForm';
import { PageHeader } from '../components/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';

type Dialog = { kind: 'create' } | { kind: 'edit'; event: EventItem } | { kind: 'seats'; event: EventItem } | { kind: 'delete'; event: EventItem } | null;

/** Admin console: create, edit and delete events, and add seats. */
export function AdminEventsPage() {
  const { notify } = useToast();
  const loader = useCallback(() => eventsApi.list({ includePast: true }), []);
  const { data: events, setData: setEvents, loading, error } = useAsyncData<EventItem[]>(loader, []);
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  const replace = (updated: EventItem) => setEvents((current) => current.map((e) => (e.id === updated.id ? updated : e)));
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.dateTime).getTime() > now);

  const create = async (payload: EventInput | EventUpdate) => {
    const created = await eventsApi.create(payload as EventInput);
    setEvents((current) => [...current, created].sort((a, b) => a.dateTime.localeCompare(b.dateTime)));
    notify(`Created ${created.name}`);
    close();
  };

  const update = (event: EventItem) => async (payload: EventInput | EventUpdate) => {
    replace(await eventsApi.update(event.id, payload as EventUpdate));
    notify(`Saved changes to ${event.name}`);
    close();
  };

  const addSeats = (event: EventItem) => async (seats: number) => {
    replace(await eventsApi.addSeats(event.id, seats));
    notify(`Added ${seats} seats to ${event.name}`);
    close();
  };

  const remove = (event: EventItem) => async () => {
    try {
      await eventsApi.remove(event.id);
      setEvents((current) => current.filter((e) => e.id !== event.id));
      notify(`Deleted ${event.name}`);
    } catch (err) {
      notify(errorMessage(err), 'error');
    }
    close();
  };

  return (
    <div>
      <PageHeader
        title="Manage events"
        subtitle="Create, edit and remove events, and release more seats."
        action={<Button onClick={() => setDialog({ kind: 'create' })}>+ New event</Button>}
      />

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          ['Total events', events.length],
          ['Upcoming', upcoming.length],
          ['Seats on sale', upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0).toLocaleString('en-IN')],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 sm:text-2xl">{value}</p>
          </div>
        ))}
      </div>

      {error ? <Alert message={error} /> : null}
      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <EmptyState icon="🗓️" title="No events yet" message="Create your first event to open it for booking." />
      ) : (
        <ul className="space-y-3">
          {events.map((event) => {
            const past = new Date(event.dateTime).getTime() <= now;
            return (
              <li
                key={event.id}
                className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">{event.code}</span>
                    <h3 className="font-bold text-slate-900">{event.name}</h3>
                    <CategoryBadge category={event.category} />
                    {past ? <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Past</span> : null}
                  </div>
                  <p className="text-sm text-slate-500">
                    {formatDateTime(event.dateTime)} · {event.venue}
                  </p>
                  <p className="text-sm text-slate-700">
                    {formatPrice(event.price)} ·{' '}
                    <span className={event.seatsAvailable === 0 ? 'font-semibold text-rose-600' : ''}>
                      {event.seatsAvailable.toLocaleString('en-IN')} seats available
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: 'seats', event })} aria-label={`Add seats to ${event.name}`}>
                    + Seats
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: 'edit', event })} aria-label={`Edit ${event.name}`}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setDialog({ kind: 'delete', event })} aria-label={`Delete ${event.name}`}>
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal title="New event" open={dialog?.kind === 'create'} onClose={close} size="lg">
        <EventForm onSubmit={create} onCancel={close} />
      </Modal>
      {dialog?.kind === 'edit' ? (
        <Modal title={`Edit ${dialog.event.name}`} open onClose={close} size="lg">
          <EventForm event={dialog.event} onSubmit={update(dialog.event)} onCancel={close} />
        </Modal>
      ) : null}
      {dialog?.kind === 'seats' ? (
        <Modal title="Add seats" open onClose={close}>
          <AddSeatsForm event={dialog.event} onSubmit={addSeats(dialog.event)} onCancel={close} />
        </Modal>
      ) : null}
      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        title="Delete this event?"
        message={
          dialog?.kind === 'delete'
            ? `${dialog.event.name} will be removed and any confirmed bookings for it will be cancelled.`
            : ''
        }
        confirmLabel="Delete event"
        onConfirm={dialog?.kind === 'delete' ? remove(dialog.event) : async () => {}}
        onClose={close}
      />
    </div>
  );
}
