import { supabase } from './supabase';
import type { TabId } from './tabs';

export type Share = { group: string; group_id: string; by: string; mine: boolean; note: string | null; at: string };
export type Item = {
  id: string; kind: string; intent: string | null; title: string; creator: string | null; year: number | null;
  url: string | null; links: Record<string, string>; address: string | null; lat?: number | null; lng?: number | null; topics: string[]; subtype: string | null;
  expires_at: string | null; price_text: string | null; in_library: boolean; imdb_id?: string | null; openlibrary_work_id?: string | null;
  status: 'to_do' | 'done' | 'dismissed'; tags: string[]; saved: boolean; private: boolean; added_by_me: boolean; shares: Share[] | null;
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
  // A session that died in the background (expired, or signed out elsewhere): App swaps in "Sign in again".
  if (res.status === 401 && token) window.dispatchEvent(new Event('q:signed-out'));
  if (!res.ok) throw new Error(body.error ?? `Q API ${res.status}`);
  return body as T;
}

export const api = {
  pile: (tab: TabId, status = 'to_do') => call<PileResponse>(`/pile?tab=${tab}&status=${status}`),
  // Every tab at once: Account › Activity lists done and skipped things.
  activity: (status: 'done' | 'dismissed') => call<PileResponse>(`/pile?status=${status}`),
  search: (q: string) => call<PileResponse>(`/search?q=${encodeURIComponent(q)}`),
  item: (id: string) => call<{ item: Item; sightings: Sighting[] }>(`/items/${id}`),
  setStatus: (id: string, status: Item['status']) => call(`/items/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  remove: (id: string) => call(`/items/${id}/delete`, { method: 'POST', body: '{}' }),
  setLocation: (id: string, lat: number, lng: number) => call<{ ok: true; saved: boolean }>(`/items/${id}/location`, { method: 'POST', body: JSON.stringify({ lat, lng }) }),
  setKind: (id: string, kind: string) => call<{ kind: string }>(`/items/${id}/kind`, { method: 'POST', body: JSON.stringify({ kind }) }),
  setTags: (id: string, tags: string[]) => call<{ tags: string[] }>(`/items/${id}/tags`, { method: 'POST', body: JSON.stringify({ tags }) }),
  save: (id: string) => call(`/items/${id}/save`, { method: 'POST' }),
  share: (id: string, group_id: string, note?: string | null) => call(`/items/${id}/share`, { method: 'POST', body: JSON.stringify({ group_id, note }) }),
  unshare: (id: string, group_id: string) => call(`/items/${id}/unshare`, { method: 'POST', body: JSON.stringify({ group_id }) }),
};

export type Group = {
  id: string; name: string; role: 'owner' | 'member';
  members: { user_id: string; name: string; role: string; me: boolean }[]; invited: string[] | null; shared: number;
};
const post = <T = { ok: boolean }>(path: string, body: unknown = {}) => call<T>(path, { method: 'POST', body: JSON.stringify(body) });
export const groups = {
  list: () => call<{ groups: Group[] }>('/groups'),
  create: (name: string) => post<{ group: { id: string; name: string } }>('/groups', { name }),
  invite: (id: string, email: string) => post<{ status: 'added' | 'invited' }>(`/groups/${id}/invite`, { email }),
  uninvite: (id: string, email: string) => post(`/groups/${id}/uninvite`, { email }),
  remove: (id: string, user_id: string) => post(`/groups/${id}/remove`, { user_id }),
  leave: (id: string) => post(`/groups/${id}/leave`),
};

export type Home = { id: string; label: string; lat: number; lng: number };
export type Me = { member: { display_name: string | null; first_name: string | null; last_name: string | null; onboarded_at: string | null; local_miles: number; road_trip_miles: number; share_group_id: string | null; tab_order?: string[] | null }; homes: Home[]; groups: { id: string; name: string; role: string }[] };
export const account = {
  me: () => call<Me>('/me'),
  addHome: (label: string, address: string, at?: { lat: number; lng: number; matched: string } | null) =>
    call<{ home: Home; matched: string }>('/homes', { method: 'POST', body: JSON.stringify({ label, address, ...(at ?? {}) }) }),
  removeHome: (id: string) => call(`/homes/${id}/delete`, { method: 'POST' }),
  setSharing: (group_id: string | null) => call('/me/sharing', { method: 'POST', body: JSON.stringify({ group_id }) }),
  setTabOrder: (order: string[]) => call('/me/tab-order', { method: 'POST', body: JSON.stringify({ order }) }),
  saveProfile: (p: { first_name: string; last_name?: string; location?: string; lat?: number; lng?: number }) =>
    call<{ ok: true; home: Home | null; location_found: boolean | null }>('/me/profile', { method: 'POST', body: JSON.stringify(p) }),
  // Your own Q as a CSV, one row per thing.
  exportCsv: () => call<{ filename: string; rows: number; csv: string }>('/me/export'),
  deleteAccount: () => call('/me/delete', { method: 'POST', body: JSON.stringify({ confirm: 'DELETE' }) }),
  // Removed from a shared Q, or it was deleted, while you were away. Shared Qs shows each once.
  notices: () => call<{ notices: Notice[] }>('/me/notices'),
  seenNotice: (id: string) => call(`/me/notices/${id}/seen`, { method: 'POST', body: '{}' }),
};
export type Notice = { id: string; kind: 'removed' | 'deleted'; group_name: string; actor_name: string | null; things: number; created_at: string };

export type Capture = {
  id: string; source: string; status: 'new' | 'processing' | 'done' | 'no_items' | 'error';
  captured_at: string; processed_at: string | null; ig_post_url: string | null; note: string | null;
  items: number; image_url: string | null;
};
export type IngestResult = { status: 'queued' | 'already_caught' | 'over_cap' | 'rejected'; capture_id?: string; error?: string };
export type Backlog = {
  sent: number; waiting: number; found: number; ignored: number; failed: number; things: number;
  last_sent_at: string | null; left: number | null; limit: number;
};
export type Token = { id: string; name: string; scope: 'read' | 'read_write'; created_at: string; last_used_at: string | null };

export const API_BASE = BASE;

export const inputs = {
  // Sends a multipart form: file (repeatable), url, note. No content-type header, so the browser sets the boundary.
  add: async (form: FormData) => {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(`${BASE}/captures`, { method: 'POST', body: form, headers: { authorization: `Bearer ${data.session?.access_token ?? ''}` } });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && data.session) window.dispatchEvent(new Event('q:signed-out'));
    if (!res.ok) throw new Error(body.error ?? `Q API ${res.status}`);
    return body as { results: IngestResult[]; queued: number; remaining_today: number | null };
  },
  recent: () => call<{ captures: Capture[]; remaining_today: number | null }>('/captures'),
  // Something Q couldn't read: read it again, or take it away.
  retry: (id: string) => call(`/captures/${id}/retry`, { method: 'POST', body: '{}' }),
  remove: (id: string) => call(`/captures/${id}/remove`, { method: 'POST', body: '{}' }),
  // How far along this person's backlog is. `left` is null for the owner, who has no limit.
  backlog: () => call<Backlog>('/captures/backlog'),
  tokens: () => call<{ tokens: Token[] }>('/tokens'),
  newToken: (name: string) => call<Token & { token: string }>('/tokens', { method: 'POST', body: JSON.stringify({ name, scope: 'read_write' }) }),
  revokeToken: (id: string) => call(`/tokens/${id}/revoke`, { method: 'POST' }),
};
