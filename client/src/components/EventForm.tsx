import { useState, type FormEvent } from 'react';
import { EVENT_CATEGORIES, type EventCategory, type EventInput, type EventItem, type EventUpdate } from '../api/types';
import { CATEGORY_STYLES } from '../lib/categories';
import { errorMessage, fieldErrors } from '../lib/errors';
import { toDateTimeLocal } from '../lib/format';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { SelectField, TextAreaField, TextField } from './ui/Field';

interface FormState {
  code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory | '';
  dateTime: string;
  price: string;
  seatsAvailable: string;
}

function initialState(event?: EventItem): FormState {
  return {
    code: event?.code ?? '',
    name: event?.name ?? '',
    description: event?.description ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? '',
    dateTime: event ? toDateTimeLocal(event.dateTime) : '',
    price: event ? String(event.price) : '0',
    seatsAvailable: '100',
  };
}

function toPayload(state: FormState): EventInput {
  return {
    code: state.code.trim(),
    name: state.name.trim(),
    description: state.description.trim(),
    venue: state.venue.trim(),
    category: state.category as EventCategory,
    dateTime: state.dateTime ? new Date(state.dateTime).toISOString() : '',
    price: Number(state.price),
    seatsAvailable: Number(state.seatsAvailable),
  };
}

/** Fields that differ from the original event; seats are excluded (use Add seats). */
function changedFields(original: FormState, current: FormState): EventUpdate {
  const before = toPayload(original);
  const after = toPayload(current);
  const keys = ['code', 'name', 'description', 'venue', 'category', 'dateTime', 'price'] as const;
  return Object.fromEntries(keys.filter((key) => before[key] !== after[key]).map((key) => [key, after[key]]));
}

interface EventFormProps {
  event?: EventItem;
  onSubmit: (payload: EventInput | EventUpdate) => Promise<void>;
  onCancel: () => void;
}

/** Create/edit form for admins. In edit mode only changed fields are sent. */
export function EventForm({ event, onSubmit, onCancel }: EventFormProps) {
  const editing = Boolean(event);
  const [original] = useState(() => initialState(event));
  const [form, setForm] = useState(original);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = editing ? changedFields(original, form) : toPayload(form);
    if (editing && Object.keys(payload).length === 0) {
      onCancel();
      return;
    }
    setSubmitting(true);
    setError(null);
    setErrors({});
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(errorMessage(err));
      setErrors(fieldErrors(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error ? <Alert message={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <TextField label="Event code" value={form.code} onChange={set('code')} error={errors.code} placeholder="ROCK-2027" required />
        <TextField label="Name" value={form.name} onChange={set('name')} error={errors.name} required />
      </div>
      <TextAreaField label="Description" value={form.description} onChange={set('description')} error={errors.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Venue" value={form.venue} onChange={set('venue')} error={errors.venue} required />
        <SelectField label="Category" value={form.category} onChange={set('category')} error={errors.category} required>
          <option value="" disabled>
            Choose a category
          </option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_STYLES[category].label}
            </option>
          ))}
        </SelectField>
      </div>
      <div className={`grid gap-4 ${editing ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        <TextField label="Date & time" type="datetime-local" value={form.dateTime} onChange={set('dateTime')} error={errors.dateTime} required />
        <TextField label="Ticket price (₹)" type="number" min={0} value={form.price} onChange={set('price')} error={errors.price} required />
        {editing ? null : (
          <TextField
            label="Seats available"
            type="number"
            min={0}
            step={1}
            value={form.seatsAvailable}
            onChange={set('seatsAvailable')}
            error={errors.seatsAvailable}
            required
          />
        )}
      </div>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
        </Button>
      </div>
    </form>
  );
}
