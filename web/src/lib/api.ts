import { supabase } from './supabase';
import type { TabId } from './tabs';

export type Share = { group: string; group_id: string; by: string; mine: boolean; note: string | null; at: string };
export type Item = {
  id: string; kind: string; intent: string | null; title: string; creator: string | null; year: number | null;
  url: string | null; links: Record<string, string>; address: string | null; lat?: number | null; lng?: number | null; topics: string[]; subtype: string | null;
  expires_at: string | null; price_text: string | null; in_library: boolean; library?: LibraryEntry | null; imdb_id?: string | null; openlibrary_work_id?: string | null;
  status: 'to_do' | 'done' | 'dismissed' | 'library'; tags: string[]; saved: boolean; private: boolean; added_by_me: boolean; shares: Share[] | null;
  times_seen: number; last_seen: string | null; image_url: string | null;
  tab: TabId; travel?: 'road_trip' | 'far_away'; miles?: number | null;
};
// A move to the Design Library: waiting for the Mac mini (queued), filed (done), or Q's suggestion (suggested).
export const LIBRARY_CATEGORIES = [
  { id: 'poster', label: 'Poster' }, { id: 'art', label: 'Art' }, { id: 'website', label: 'Website' },
  { id: 'motion-graphics', label: 'Motion' }, { id: 'photo', label: 'Photo' }, { id: 'reference', label: 'Reference' },
] as const;
export type LibraryCategory = typeof LIBRARY_CATEGORIES[number]['id'];
export type LibraryEntry = { status: 'queued' | 'done' | 'suggested' | 'removed'; category: LibraryCategory; by?: string; at?: string; via?: string };
// Q's first guess at the library category, from how the catch was filed (same table as q-api's library.ts).
export function guessCategory(item: Item): LibraryCategory {
  const s = (item.subtype ?? '').toLowerCase();
  if (s === 'poster' || s === 'typography') return 'poster';
  if (['illustration', 'art', 'generative', 'digital-art', 'digital art'].includes(s)) return 'art';
  if (s === 'interface' || s === 'website' || s === 'web' || item.kind === 'website') return 'website';
  if (['photography', 'photo', 'still', 'film-still', 'architecture', 'interior'].includes(s)) return 'photo';
  if (s === 'motion' || s === 'animation' || item.kind === 'video') return 'motion-graphics';
  return 'reference';
}

export type Sighting = {
  id: string; title_seen: string; creator_seen: string | null; evidence: string | null; confidence: number | null;
  status: string; ig_handle: string | null; ig_post_url: string | null; captured_at: string; image_url: string | null;
};
export type PileResponse = { items: Item[]; counts: Record<TabId, number>; trips?: string[][] };

const BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/q-api`;

// An invite key from a link or typed on the sign-in page. Sent with every call until the first sign-in uses it.
const KEY_STORE = 'q:invite-key';
export function inviteKey(): string | null {
  try { return localStorage.getItem(KEY_STORE); } catch { return null; }
}
export function setInviteKey(key: string | null) {
  try { if (key) localStorage.setItem(KEY_STORE, key); else localStorage.removeItem(KEY_STORE); } catch { /* private window */ }
}
// The email's link is /invite/?key=…. Keep it now: App tidies the address (and drops ?key) as it starts.
const keyInLink = new URLSearchParams(window.location.search).get('key');
if (keyInLink) setInviteKey(keyInLink);

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const key = inviteKey();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token ?? ''}`, ...(key ? { 'x-q-invite-key': key } : {}), ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  // A session that died in the background (expired, or signed out elsewhere): App swaps in "Sign in again".
  if (res.status === 401 && token) window.dispatchEvent(new Event('q:signed-out'));
  // Signed in, but no Q: no invite for this email and no good key. App shows the way in.
  if (res.status === 403 && body.error === 'Q is invite-only') window.dispatchEvent(new Event('q:no-access'));
  if (!res.ok) throw new Error(body.error ?? `Q API ${res.status}`);
  return body as T;
}

export const api = {
  pile: (tab: TabId, status = 'to_do') => call<PileResponse>(`/pile?tab=${tab}&status=${status}`),
  // Every tab at once: Account › Activity lists done and skipped things.
  moveToLibrary: (id: string, category: LibraryCategory) => call(`/items/${id}/library`, { method: 'POST', body: JSON.stringify({ category }) }),
  undoLibrary: (id: string) => call(`/items/${id}/library/undo`, { method: 'POST', body: '{}' }),
  activity: (status: 'done' | 'dismissed' | 'library') => call<PileResponse>(`/pile?status=${status}`),
  search: (q: string) => call<PileResponse>(`/search?q=${encodeURIComponent(q)}`),
  item: (id: string) => call<{ item: Item; sightings: Sighting[] }>(`/items/${id}`),
  setStatus: (id: string, status: Item['status']) => call(`/items/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  remove: (id: string) => call(`/items/${id}/delete`, { method: 'POST', body: '{}' }),
  setLocation: (id: string, lat: number, lng: number) => call<{ ok: true; saved: boolean }>(`/items/${id}/location`, { method: 'POST', body: JSON.stringify({ lat, lng }) }),
  // subtype: the type within the category (what kind of place). Left out, the type stays as it is; null clears it.
  setKind: (id: string, kind: string, subtype?: string | null) =>
    call<{ kind: string; subtype?: string | null }>(`/items/${id}/kind`, { method: 'POST', body: JSON.stringify(subtype === undefined ? { kind } : { kind, subtype }) }),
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
export type Me = { member: { display_name: string | null; first_name: string | null; last_name: string | null; onboarded_at: string | null; local_miles: number; road_trip_miles: number; share_group_id: string | null; tab_order?: string[] | null }; homes: Home[]; groups: { id: string; name: string; role: string }[]; admin?: boolean };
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
export type Invite = {
  id: string; key: string; link: string; email: string; name: string | null; note: string | null; created_at: string; expires_at: string;
  sent_at: string | null; used_at: string | null; group_name?: string | null; used_by_name?: string | null;
};
export type AccessRequest = { id: string; email: string; created_at: string };
export const admin = {
  invites: () => call<{ invites: Invite[]; requests: AccessRequest[]; groups: { id: string; name: string }[]; email_ready: boolean }>('/admin/invites'),
  invite: (p: { email: string; name?: string; note?: string; group_id?: string | null }) =>
    call<{ invite: Invite; sent: boolean; send_error?: string }>('/admin/invites', { method: 'POST', body: JSON.stringify(p) }),
  resend: (id: string) => call<{ invite: Invite; sent: boolean; send_error?: string }>(`/admin/invites/${id}/resend`, { method: 'POST', body: '{}' }),
  cancel: (id: string) => call(`/admin/invites/${id}/cancel`, { method: 'POST', body: '{}' }),
  dismiss: (id: string) => call(`/admin/requests/${id}/dismiss`, { method: 'POST', body: '{}' }),
};

// Before sign-in: no session needed.
export const access = {
  checkKey: async (key: string): Promise<{ status: 'ok' | 'used' | 'ended' | 'unknown'; from?: string | null }> => {
    const res = await fetch(`${BASE}/invite-key?key=${encodeURIComponent(key)}`);
    if (!res.ok) throw new Error(`Q API ${res.status}`);
    return res.json();
  },
  request: async (email: string) => {
    const res = await fetch(`${BASE}/access-request`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `Q API ${res.status}`);
  },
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
