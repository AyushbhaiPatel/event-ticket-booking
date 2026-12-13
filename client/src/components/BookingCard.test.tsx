import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NOW, makeBooking } from '../test/fixtures';
import { BookingCard } from './BookingCard';

describe('BookingCard', () => {
  it('shows booking details including the price paid', () => {
    render(<BookingCard booking={makeBooking()} onCancel={vi.fn()} now={NOW} />);

    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();
    expect(screen.getByText(/1,000/)).toBeInTheDocument();
    expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
  });

  it('offers Cancel for a confirmed booking of a future event', async () => {
    const onCancel = vi.fn();
    render(<BookingCard booking={makeBooking()} onCancel={onCancel} now={NOW} />);

    await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));

    expect(onCancel).toHaveBeenCalledWith('bk-1');
  });

  it('hides Cancel for a cancelled booking', () => {
    render(
      <BookingCard booking={makeBooking({ status: 'cancelled', cancelledAt: '2030-02-02T00:00:00Z' })} onCancel={vi.fn()} now={NOW} />,
    );

    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
  });

  it('hides Cancel once the event has started', () => {
    const booking = makeBooking();
    booking.event.dateTime = '2030-03-01T08:00:00.000Z';
    render(<BookingCard booking={booking} onCancel={vi.fn()} now={NOW} />);

    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });
});
