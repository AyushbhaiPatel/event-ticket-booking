import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { bookingsApi } from '../api/bookings';
import { makeBooking } from '../test/fixtures';
import { renderWithProviders, userSession } from '../test/renderWithProviders';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/bookings', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }));

const future = new Date(Date.now() + 7 * 864e5).toISOString();

describe('MyBookingsPage', () => {
  it('lists bookings and cancels one after confirmation', async () => {
    const booking = makeBooking({ event: { ...makeBooking().event, dateTime: future } });
    vi.mocked(bookingsApi.mine).mockResolvedValue([booking]);
    vi.mocked(bookingsApi.cancel).mockResolvedValue({ ...booking, status: 'cancelled', cancelledAt: new Date().toISOString() });
    renderWithProviders(<MyBookingsPage />, { session: userSession });

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /yes, cancel/i }));

    expect(bookingsApi.cancel).toHaveBeenCalledWith('bk-1');
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking for/i })).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no bookings', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([]);
    renderWithProviders(<MyBookingsPage />, { session: userSession });

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
