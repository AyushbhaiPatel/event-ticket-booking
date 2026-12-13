import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { eventsApi } from '../api/events';
import { makeBooking, makeEvent } from '../test/fixtures';
import { renderWithProviders, userSession } from '../test/renderWithProviders';
import { EventsPage } from './EventsPage';

vi.mock('../api/events', () => ({ eventsApi: { search: vi.fn(), book: vi.fn() } }));

const future = (days: number) => new Date(Date.now() + days * 864e5).toISOString();

describe('EventsPage', () => {
  beforeEach(() => {
    vi.mocked(eventsApi.search).mockReset();
    vi.mocked(eventsApi.book).mockReset();
  });

  it('shows upcoming events and books tickets, updating seats left', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue([
      makeEvent({ id: 'e1', name: 'Rock Night', dateTime: future(3), seatsAvailable: 5 }),
      makeEvent({ id: 'e2', code: 'SOLD', name: 'Sold Out Show', dateTime: future(4), seatsAvailable: 0 }),
    ]);
    vi.mocked(eventsApi.book).mockResolvedValue(makeBooking({ tickets: 2 }));
    renderWithProviders(<EventsPage />, { session: userSession });

    const rockCard = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article')!;
    expect(within(rockCard).getByText(/5 seats left/i)).toBeInTheDocument();
    await userEvent.selectOptions(within(rockCard).getByLabelText(/tickets/i), '2');
    await userEvent.click(within(rockCard).getByRole('button', { name: /book 2 tickets/i }));

    expect(eventsApi.book).toHaveBeenCalledWith('e1', 2);
    expect(await within(rockCard).findByText(/3 seats left/i)).toBeInTheDocument();
    const soldCard = screen.getByRole('heading', { name: 'Sold Out Show' }).closest('article')!;
    expect(within(soldCard).getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('searches with the chosen filters', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue([]);
    renderWithProviders(<EventsPage />, { session: userSession });

    await userEvent.type(screen.getByLabelText(/search by name/i), 'jazz');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await userEvent.type(screen.getByLabelText(/max price/i), '1000');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(eventsApi.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'jazz', category: 'concert', maxPrice: '1000' }),
    );
    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
  });
});
