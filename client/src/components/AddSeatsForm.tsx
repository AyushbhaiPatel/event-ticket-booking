import { useState, type FormEvent } from 'react';
import type { EventItem } from '../api/types';
import { errorMessage } from '../lib/errors';
import { pluralize } from '../lib/format';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { TextField } from './ui/Field';

export function AddSeatsForm({ event, onSubmit, onCancel }: { event: EventItem; onSubmit: (seats: number) => Promise<void>; onCancel: () => void }) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const count = Number(seats);
  const valid = Number.isInteger(count) && count >= 1;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError('Seats must be a whole number of at least 1');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(count);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        <span className="font-semibold text-slate-900">{event.name}</span> currently has {pluralize(event.seatsAvailable, 'seat')} available.
      </p>
      {error ? <Alert message={error} /> : null}
      <TextField label="Seats to add" type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} autoFocus />
      {valid ? <p className="text-xs text-slate-500">New total: {pluralize(event.seatsAvailable + count, 'seat')}</p> : null}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add seats'}
        </Button>
      </div>
    </form>
  );
}
