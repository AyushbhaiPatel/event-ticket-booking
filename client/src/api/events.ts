import { apiRequest } from './client';
import type { Booking, EventFilters, EventInput, EventItem, EventUpdate } from './types';

function toQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === '') continue;
    params.set(key, key === 'from' || key === 'to' ? new Date(value).toISOString() : String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const eventsApi = {
  list: (options: { includePast?: boolean } = {}) =>
    apiRequest<{ events: EventItem[] }>(`/api/events${options.includePast ? '?includePast=true' : ''}`).then(
      (r) => r.events,
    ),
  search: (filters: EventFilters) =>
    apiRequest<{ events: EventItem[] }>(`/api/events/search${toQuery(filters)}`).then((r) => r.events),
  create: (input: EventInput) =>
    apiRequest<{ event: EventItem }>('/api/events', { method: 'POST', body: input }).then((r) => r.event),
  update: (id: string, input: EventUpdate) =>
    apiRequest<{ event: EventItem }>(`/api/events/${id}`, { method: 'PUT', body: input }).then((r) => r.event),
  remove: (id: string) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    apiRequest<{ event: EventItem }>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }).then(
      (r) => r.event,
    ),
  book: (id: string, tickets: number) =>
    apiRequest<{ booking: Booking }>(`/api/events/${id}/book`, { method: 'POST', body: { tickets } }).then(
      (r) => r.booking,
    ),
};
