// Which tab an entity lands in, and (for Travel) which bucket and trip.
// Shared logic: keep web/src/lib/tabs.ts in sync with the TAB list here.

export const TABS = ['places', 'events', 'film', 'music', 'books', 'travel', 'food', 'design', 'products', 'style', 'apps', 'tips', 'articles'] as const;
export type Tab = (typeof TABS)[number];

export type Home = { label: string; lat: number; lng: number };
export type Ranges = { localMiles: number; roadTripMiles: number };
export const DEFAULT_RANGES: Ranges = { localMiles: 100, roadTripMiles: 450 };

type EntityLike = { kind: string; intent: string | null; lat: number | null; lng: number | null; subtype?: string | null };

export function milesBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(bLat - aLat), dLng = r(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export function nearestHomeMiles(e: EntityLike, homes: Home[]): number | null {
  if (e.lat == null || e.lng == null || homes.length === 0) return null;
  return Math.min(...homes.map((h) => milesBetween(h.lat, h.lng, e.lat!, e.lng!)));
}

export type Placement = { tab: Tab; travel?: 'road_trip' | 'far_away'; miles?: number | null };

export function placeEntity(e: EntityLike, homes: Home[], ranges: Ranges = DEFAULT_RANGES): Placement {
  switch (e.kind) {
    case 'film': case 'tv': case 'game': return { tab: 'film' };
    case 'track': case 'album': case 'artist': case 'podcast': return { tab: 'music' };
    case 'book': return { tab: 'books' };
    case 'design': return { tab: 'design' };
    case 'event': return { tab: 'events' };
    case 'product': return { tab: 'products' };
    case 'style': return { tab: 'style' };
    case 'recipe': return { tab: 'food' };
    case 'tip': return { tab: 'tips' };
    case 'app': case 'tool': case 'website': return { tab: 'apps' };
    // A tutorial is a how-to; any other video is something to watch.
    case 'video': return { tab: e.subtype === 'tutorial' ? 'tips' : 'film' };
    case 'article': return { tab: 'articles' };
    case 'deal': return { tab: 'travel', travel: 'far_away' };
    case 'place': {
      // Places to try or buy (a class, a spa, a tasting) sort by distance like any other place; there's no separate Experiences tab.
      const miles = nearestHomeMiles(e, homes);
      if (miles == null || miles <= ranges.localMiles) return { tab: 'places', miles };
      return { tab: 'travel', travel: miles <= ranges.roadTripMiles ? 'road_trip' : 'far_away', miles };
    }
    // Articles is the personal reading pile, so anything the daily run couldn't place waits there.
    default: return { tab: 'articles' };
  }
}

// Group travel places into trips: single-link clusters of stops within `linkMiles` of each other.
export function clusterTrips<T extends { id: string; lat: number | null; lng: number | null }>(items: T[], linkMiles = 50): T[][] {
  const located = items.filter((i) => i.lat != null && i.lng != null);
  const parent = new Map(located.map((i) => [i.id, i.id]));
  const find = (x: string): string => (parent.get(x) === x ? x : find(parent.get(x)!));
  for (let a = 0; a < located.length; a++)
    for (let b = a + 1; b < located.length; b++)
      if (milesBetween(located[a].lat!, located[a].lng!, located[b].lat!, located[b].lng!) <= linkMiles)
        parent.set(find(located[a].id), find(located[b].id));
  const groups = new Map<string, T[]>();
  for (const i of located) {
    const root = find(i.id);
    groups.set(root, [...(groups.get(root) ?? []), i]);
  }
  const unlocated = items.filter((i) => i.lat == null || i.lng == null).map((i) => [i]);
  return [...groups.values(), ...unlocated];
}
