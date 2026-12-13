import type { Booking, EventItem } from '../api/types';

export const NOW = new Date('2030-03-01T12:00:00Z');

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'evt-1',
    code: 'ROCK-1',
    name: 'Rock Night',
    description: 'Loud guitars',
    venue: 'Arena, Mumbai',
    category: 'concert',
    dateTime: '2030-03-10T19:00:00.000Z',
    price: 500,
    seatsAvailable: 10,
    createdAt: '2030-01-01T00:00:00.000Z',
    updatedAt: '2030-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'bk-1',
    event: {
      id: 'evt-1',
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'Arena, Mumbai',
      category: 'concert',
      dateTime: '2030-03-10T19:00:00.000Z',
    },
    tickets: 2,
    unitPrice: 500,
    totalPrice: 1000,
    status: 'confirmed',
    bookedAt: '2030-02-01T10:00:00.000Z',
    cancelledAt: null,
    ...overrides,
  };
}
