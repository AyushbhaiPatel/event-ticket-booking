import { apiRequest } from './client';
import type { Booking } from './types';

export const bookingsApi = {
  mine: () => apiRequest<{ bookings: Booking[] }>('/api/bookings/me').then((r) => r.bookings),
  cancel: (id: string) =>
    apiRequest<{ booking: Booking }>(`/api/bookings/${id}/cancel`, { method: 'POST' }).then((r) => r.booking),
};
