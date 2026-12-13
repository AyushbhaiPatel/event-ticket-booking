import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { eventsApi } from '../api/events';
import { makeEvent } from '../test/fixtures';
import { adminSession, renderWithProviders } from '../test/renderWithProviders';
import { AdminEventsPage } from './AdminEventsPage';

vi.mock('../api/events', () => ({
  eventsApi: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}));

const future = new Date(Date.now() + 5 * 864e5).toISOString();
const jazz = makeEvent({ id: 'e1', name: 'Jazz Night', dateTime: future, seatsAvailable: 0 });

describe('AdminEventsPage', () => {
  beforeEach(() => {
    vi.mocked(eventsApi.list).mockResolvedValue([jazz]);
  });

  it('loads every event, including past ones', async () => {
    renderWithProviders(<AdminEventsPage />, { session: adminSession });

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(eventsApi.list).toHaveBeenCalledWith({ includePast: true });
  });

  it('adds seats to an event', async () => {
    vi.mocked(eventsApi.addSeats).mockResolvedValue({ ...jazz, seatsAvailable: 25 });
    renderWithProviders(<AdminEventsPage />, { session: adminSession });

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Jazz Night' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.clear(within(dialog).getByLabelText(/seats to add/i));
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '25');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 25);
    expect(await screen.findByText('25 seats available')).toBeInTheDocument();
  });

  it('rejects a fractional seat count before calling the API', async () => {
    renderWithProviders(<AdminEventsPage />, { session: adminSession });

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Jazz Night' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.clear(within(dialog).getByLabelText(/seats to add/i));
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '2.5');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent(/whole number/i);
    expect(eventsApi.addSeats).not.toHaveBeenCalled();
  });

  it('deletes an event after confirmation', async () => {
    vi.mocked(eventsApi.remove).mockResolvedValue(undefined);
    renderWithProviders(<AdminEventsPage />, { session: adminSession });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Jazz Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));

    expect(eventsApi.remove).toHaveBeenCalledWith('e1');
    expect(await screen.findByText(/no events yet/i)).toBeInTheDocument();
  });
});
