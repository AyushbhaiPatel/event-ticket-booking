import type { EventItem } from '../api/types';
import { CATEGORY_STYLES } from '../lib/categories';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { BookingControl } from './BookingControl';
import { CategoryBadge } from './CategoryBadge';

const LOW_SEATS = 20;

function SeatsLeft({ seats }: { seats: number }) {
  if (seats === 0) return <span className="font-semibold text-rose-600">Sold out</span>;
  if (seats <= LOW_SEATS) return <span className="font-semibold text-amber-600">Only {pluralize(seats, 'seat')} left</span>;
  return <span className="text-slate-500">{pluralize(seats, 'seat')} left</span>;
}

export function EventCard({ event, onBook }: { event: EventItem; onBook: (event: EventItem, tickets: number) => Promise<void> }) {
  const style = CATEGORY_STYLES[event.category];
  const date = new Date(event.dateTime);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/10">
      <div className={`relative h-32 bg-gradient-to-br ${style.gradient} p-4`}>
        <span className="absolute right-4 top-3 text-5xl opacity-90 drop-shadow transition group-hover:scale-110" aria-hidden="true">
          {style.emoji}
        </span>
        <div className="inline-flex flex-col items-center rounded-2xl bg-white/95 px-3 py-1.5 text-center shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
            {date.toLocaleString('en-IN', { month: 'short' })}
          </span>
          <span className="text-xl font-extrabold leading-none text-slate-900">{date.getDate()}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-[11px] font-medium text-slate-400">{event.code}</span>
        </div>
        <div>
          <h3 className="text-lg font-bold leading-snug text-slate-900">{event.name}</h3>
          {event.description ? <p className="mt-1 line-clamp-2 text-sm text-slate-500">{event.description}</p> : null}
        </div>
        <dl className="space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <dt aria-label="When">🗓️</dt>
            <dd>{formatDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt aria-label="Where">📍</dt>
            <dd className="truncate">{event.venue}</dd>
          </div>
        </dl>
        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs text-slate-500">per ticket</p>
            <p className="text-xl font-extrabold text-slate-900">{formatPrice(event.price)}</p>
          </div>
          <p className="text-sm">
            <SeatsLeft seats={event.seatsAvailable} />
          </p>
        </div>
        <BookingControl event={event} onBook={(tickets) => onBook(event, tickets)} />
      </div>
    </article>
  );
}
