import type { EventCategory } from '../api/types';
import { CATEGORY_STYLES } from '../lib/categories';

export function CategoryBadge({ category }: { category: EventCategory }) {
  const style = CATEGORY_STYLES[category];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}>
      <span aria-hidden="true">{style.emoji}</span>
      {style.label}
    </span>
  );
}
