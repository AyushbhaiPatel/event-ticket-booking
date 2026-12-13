import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeEvent } from '../test/fixtures';
import { EventForm } from './EventForm';

describe('EventForm', () => {
  it('collects every field needed to create an event', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/event code/i), 'JAZZ-9');
    await userEvent.type(screen.getByLabelText(/^name/i), 'Jazz Night');
    await userEvent.type(screen.getByLabelText(/venue/i), 'Blue Frog');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await userEvent.type(screen.getByLabelText(/date & time/i), '2031-05-01T20:00');
    await userEvent.clear(screen.getByLabelText(/ticket price/i));
    await userEvent.type(screen.getByLabelText(/ticket price/i), '750');
    await userEvent.clear(screen.getByLabelText(/seats/i));
    await userEvent.type(screen.getByLabelText(/seats/i), '120');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'JAZZ-9',
      name: 'Jazz Night',
      description: '',
      venue: 'Blue Frog',
      category: 'concert',
      dateTime: new Date('2031-05-01T20:00').toISOString(),
      price: 750,
      seatsAvailable: 120,
    });
  });

  it('only sends changed fields when editing and never edits seats directly', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventForm event={makeEvent()} onSubmit={onSubmit} onCancel={vi.fn()} />);

    expect(screen.queryByLabelText(/seats/i)).not.toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText(/^name/i));
    await userEvent.type(screen.getByLabelText(/^name/i), 'Rock Night Reloaded');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Rock Night Reloaded' });
  });

  it('shows field errors returned by the server', async () => {
    const { ApiError } = await import('../api/client');
    const onSubmit = vi.fn(async () => {
      throw new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with code "ROCK-1" already exists');
    });
    render(<EventForm event={makeEvent()} onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/^name/i), '!');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with code "ROCK-1" already exists');
  });
});
