import type { Home, Item } from './api';

// Where distance is measured from: the nearest saved home, one specific home, or this device right now.
export type Origin = 'nearest' | 'here' | { home: string };
export type Point = { lat: number; lng: number };
export const RADII = [5, 10, 25, 50, 100, 250] as const;

// The tabs where every item is somewhere you'd go, so a radius narrows the list rather than emptying it.
// Travel is left out: it holds far-away places and deals with no position, so any radius would hide most of it.
// Film, music, books, design, products, articles, content and search results have no positions at all.
export const DISTANCE_TABS: readonly string[] = ['places', 'events', 'experiences'];

export function miles(a: Point, b: Point): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

// Miles from the chosen origin to the item, or null when either end has no known position.
export function distanceTo(item: Item, origin: Origin, homes: Home[], here: Point | null): number | null {
  if (item.lat == null || item.lng == null) return null;
  const at = { lat: item.lat, lng: item.lng };
  // Nearest home, worked out here so it covers every kind with a position (events too), not just places.
  if (origin === 'nearest') return homes.length ? Math.min(...homes.map((h) => miles(h, at))) : null;
  const from = origin === 'here' ? here : homes.find((h) => h.id === origin.home) ?? null;
  return from ? miles(from, at) : null;
}

export type DistancePrefs = { origin: Origin; radius: number | null };
export function loadDistance(): DistancePrefs {
  try {
    const raw = JSON.parse(localStorage.getItem('q-distance') ?? '{}');
    const o = raw.origin;
    return {
      // "here" needs a fresh permission each visit, so it never starts selected.
      origin: o && typeof o === 'object' && typeof o.home === 'string' ? { home: o.home } : 'nearest',
      radius: RADII.includes(raw.radius) ? raw.radius : null,
    };
  } catch { return { origin: 'nearest', radius: null }; }
}
export function saveDistance(p: DistancePrefs) {
  try { localStorage.setItem('q-distance', JSON.stringify(p.origin === 'here' ? { ...p, origin: 'nearest' } : p)); } catch { /* private mode */ }
}
