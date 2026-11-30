import type { Item } from './api';

// Dated items (events, deals) carry one date, expires_at: the day it happens or its last day.
// Compared as calendar days in the viewer's time zone, so tonight's event is still "coming up" today.
export function todayKey(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export type When = 'upcoming' | 'past' | null;
export function when(item: Pick<Item, 'expires_at'>, today = todayKey()): When {
  if (!item.expires_at) return null;
  return item.expires_at.slice(0, 10) >= today ? 'upcoming' : 'past';
}

// "2026-12-09" → a local Date at midnight (not UTC, which would show the day before in California).
export function dayOf(key: string): Date {
  const [y, m, d] = key.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shortDate(key: string): string {
  return dayOf(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Upcoming dated items, soonest first, grouped by month.
export function upcomingByMonth(items: Item[], today = todayKey()): { month: string; items: Item[] }[] {
  const up = items.filter((i) => when(i, today) === 'upcoming').sort((a, b) => a.expires_at!.localeCompare(b.expires_at!));
  const groups: { month: string; items: Item[] }[] = [];
  for (const i of up) {
    const month = dayOf(i.expires_at!).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    if (groups.at(-1)?.month !== month) groups.push({ month, items: [] });
    groups.at(-1)!.items.push(i);
  }
  return groups;
}
