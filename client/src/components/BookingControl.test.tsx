import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NOW, makeEvent } from '../test/fixtures';
import { BookingControl } from './BookingControl';

function renderControl(eventOverrides = {}, onBook = vi.fn().mockResolvedValue(undefined)) {
  render(<BookingControl event={makeEvent(eventOverrides)} onBook={onBook} now={NOW} />);
  return { onBook };
}

describe('BookingControl', () => {
  it('books the chosen number of tickets', async () => {
    const { onBook } = renderControl({ seatsAvailable: 5 });

    await userEvent.selectOptions(screen.getByLabelText(/tickets/i), '3');
    await userEvent.click(screen.getByRole('button', { name: /book 3 tickets/i }));

    expect(onBook).toHaveBeenCalledWith(3);
  });

  it('only offers as many tickets as there are seats', () => {
    renderControl({ seatsAvailable: 2 });

    const options = screen.getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual(['1', '2']);
  });

  it('disables the Book button when the event is sold out', () => {
    renderControl({ seatsAvailable: 0 });

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.queryByLabelText(/tickets/i)).not.toBeInTheDocument();
  });

  it('disables the Book button when the event has already started', () => {
    renderControl({ dateTime: '2030-03-01T11:00:00.000Z' });

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });

  it('disables the button and shows progress while the booking is in flight', async () => {
    let finish: () => void = () => {};
    const onBook = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    renderControl({}, onBook);

    await userEvent.click(screen.getByRole('button', { name: /book 1 ticket/i }));

    expect(screen.getByRole('button', { name: /booking/i })).toBeDisabled();
    finish();
    expect(await screen.findByRole('button', { name: /book 1 ticket/i })).toBeEnabled();
  });
});
