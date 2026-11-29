import { supabase } from './supabase';
import type { TabId } from './tabs';

export type Share = { group: string; by: string; note: string | null; at: string };
export type Item = {
  id: string; kind: string; intent: string | null; title: string; creator: string | null; year: number | null;
  url: string | null; links: Record<string, string>; address: string | null;
  expires_at: string | null; price_text: string | null; in_library: boolean;
  status: 'to_do' | 'done' | 'dismissed'; tags: string[]; saved: boolean; shares: Share[] | null;
  times_seen: number; last_seen: string | null; image_url: string | null;
  tab: TabId; travel?: 'road_trip' | 'far_away'; miles?: number | null;
};
export type Sighting = {
  id: string; title_seen: string; creator_seen: string | null; evidence: string | null; confidence: number | null;
  status: string; ig_handle: string | null; ig_post_url: string | null; captured_at: string; image_url: string | null;
};
export type PileResponse = { items: Item[]; counts: Record<TabId, number>; trips?: string[][] };

const BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/q-api`;

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token ?? ''}`, ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Q API ${res.status}`);
  return body as T;
}

export const api = {
  pile: (tab: TabId, status = 'to_do') => call<PileResponse>(`/pile?tab=${tab}&status=${status}`),
  search: (q: string) => call<PileResponse>(`/search?q=${encodeURIComponent(q)}`),
  item: (id: string) => call<{ item: Item; sightings: Sighting[] }>(`/items/${id}`),
  setStatus: (id: string, status: Item['status']) => call(`/items/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  setTags: (id: string, tags: string[]) => call<{ tags: string[] }>(`/items/${id}/tags`, { method: 'POST', body: JSON.stringify({ tags }) }),
  save: (id: string) => call(`/items/${id}/save`, { method: 'POST' }),
};

export type Home = { id: string; label: string; lat: number; lng: number };
export type Me = { member: { display_name: string | null; local_miles: number; road_trip_miles: number }; homes: Home[]; groups: { id: string; name: string; role: string }[] };
export const account = {
  me: () => call<Me>('/me'),
  addHome: (label: string, address: string) => call<{ home: Home; matched: string }>('/homes', { method: 'POST', body: JSON.stringify({ label, address }) }),
  removeHome: (id: string) => call(`/homes/${id}/delete`, { method: 'POST' }),
};
