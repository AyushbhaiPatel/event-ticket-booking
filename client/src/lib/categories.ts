import type { EventCategory } from '../api/types';

interface CategoryStyle {
  label: string;
  emoji: string;
  gradient: string;
  badge: string;
}

/** Visual identity per category, used for card headers and badges. */
export const CATEGORY_STYLES: Record<EventCategory, CategoryStyle> = {
  concert: { label: 'Concert', emoji: '🎸', gradient: 'from-fuchsia-500 via-purple-500 to-indigo-500', badge: 'bg-fuchsia-100 text-fuchsia-700' },
  conference: { label: 'Conference', emoji: '🎤', gradient: 'from-sky-500 via-blue-500 to-indigo-500', badge: 'bg-sky-100 text-sky-700' },
  sports: { label: 'Sports', emoji: '🏟️', gradient: 'from-emerald-500 via-green-500 to-teal-500', badge: 'bg-emerald-100 text-emerald-700' },
  theatre: { label: 'Theatre', emoji: '🎭', gradient: 'from-rose-500 via-red-500 to-orange-500', badge: 'bg-rose-100 text-rose-700' },
  comedy: { label: 'Comedy', emoji: '😂', gradient: 'from-amber-400 via-orange-500 to-pink-500', badge: 'bg-amber-100 text-amber-800' },
  festival: { label: 'Festival', emoji: '🎪', gradient: 'from-pink-500 via-rose-500 to-yellow-500', badge: 'bg-pink-100 text-pink-700' },
  workshop: { label: 'Workshop', emoji: '🛠️', gradient: 'from-cyan-500 via-teal-500 to-emerald-500', badge: 'bg-cyan-100 text-cyan-700' },
  other: { label: 'Other', emoji: '✨', gradient: 'from-slate-500 via-slate-600 to-slate-700', badge: 'bg-slate-200 text-slate-700' },
};
