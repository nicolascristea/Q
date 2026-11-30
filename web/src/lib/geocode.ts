import { api, type Item } from './api';

// Geocoding runs here in the browser: OpenStreetMap's free geocoders turn away requests from Supabase's servers.
// Nominatim allows one request a second, so lookups are queued and spaced out.
export type Found = { lat: number; lng: number; matched: string };

// Same clean-up as the API: drop "(Inner Richmond)" and "near", then fall back one level (street → town).
export function queries(address: string): string[] {
  const parts = address.replace(/\([^)]*\)/g, ' ').split(',')
    .map((p) => p.replace(/^\s*(near|outside|off)\s+/i, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const out = [parts.join(', ')];
  if (parts.length > 2) out.push(parts.slice(1).join(', '));
  return [...new Set(out)].filter(Boolean);
}

let queue: Promise<unknown> = Promise.resolve();
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
function spaced<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(() => wait(1100), () => wait(1100));
  return run;
}

async function one(q: string): Promise<Found | null> {
  const n = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: 'json', limit: '1' })}`).catch(() => null);
  if (n?.ok) {
    const h = (await n.json())[0];
    if (h) return { lat: Number(h.lat), lng: Number(h.lon), matched: h.display_name };
  }
  const p = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams({ q, limit: '1' })}`).catch(() => null);
  if (p?.ok) {
    const f = (await p.json()).features?.[0];
    if (f?.geometry?.coordinates) {
      const pr = f.properties ?? {};
      return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], matched: [pr.name, pr.state, pr.country].filter(Boolean).join(', ') };
    }
  }
  return null;
}

export async function geocode(address: string): Promise<Found | null> {
  for (const q of queries(address)) {
    const hit = await spaced(() => one(q));
    if (hit) return hit;
  }
  return null;
}

// Fill in positions for items in view that have an address but no coordinates, a few per visit.
const tried = new Set<string>();
export async function locateMissing(items: Item[], limit = 5): Promise<number> {
  const todo = items.filter((i) => i.lat == null && i.address && !tried.has(i.id)).slice(0, limit);
  let saved = 0;
  for (const i of todo) {
    tried.add(i.id);
    const hit = await geocode(i.address!);
    if (hit) { await api.setLocation(i.id, hit.lat, hit.lng).catch(() => null); saved++; }
  }
  return saved;
}
