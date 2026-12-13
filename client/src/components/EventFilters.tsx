import { useState, type FormEvent } from 'react';
import { EVENT_CATEGORIES, type EventCategory, type EventFilters as Filters } from '../api/types';
import { CATEGORY_STYLES } from '../lib/categories';
import { Button } from './ui/Button';
import { SelectField, TextField } from './ui/Field';

export const EMPTY_FILTERS: Filters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export function EventFilters({ onSearch }: { onSearch: (filters: Filters) => void }) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showMore, setShowMore] = useState(false);

  const set = (key: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((current) => ({ ...current, [key]: e.target.value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(filters);
  };

  const reset = () => {
    setFilters(EMPTY_FILTERS);
    onSearch(EMPTY_FILTERS);
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-4 shadow-lg shadow-indigo-500/5 ring-1 ring-slate-200 sm:p-5" role="search">
      <div className="grid gap-3 sm:grid-cols-[2fr_1.5fr_1fr]">
        <TextField label="Search by name" placeholder="e.g. Jazz, JSConf…" value={filters.name} onChange={set('name')} />
        <TextField label="Venue" placeholder="City or venue" value={filters.venue} onChange={set('venue')} />
        <SelectField label="Category" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {EVENT_CATEGORIES.map((category: EventCategory) => (
            <option key={category} value={category}>
              {CATEGORY_STYLES[category].label}
            </option>
          ))}
        </SelectField>
      </div>
      <div className={`${showMore ? 'grid' : 'hidden'} mt-3 grid-cols-2 gap-3 sm:grid sm:grid-cols-4`}>
        <TextField label="From date" type="date" value={filters.from} onChange={set('from')} />
        <TextField label="To date" type="date" value={filters.to} onChange={set('to')} />
        <TextField label="Min price" type="number" min={0} inputMode="numeric" placeholder="₹0" value={filters.minPrice} onChange={set('minPrice')} />
        <TextField label="Max price" type="number" min={0} inputMode="numeric" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit">Search</Button>
        <Button variant="ghost" onClick={reset}>
          Reset
        </Button>
        <button
          type="button"
          onClick={() => setShowMore((open) => !open)}
          className="ml-auto text-sm font-semibold text-indigo-600 sm:hidden"
          aria-expanded={showMore}
        >
          {showMore ? 'Fewer filters' : 'Dates & prices'}
        </button>
      </div>
    </form>
  );
}
