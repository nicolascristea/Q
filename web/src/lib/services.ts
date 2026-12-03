import type { Item } from './api';

// "Where can I watch, hear or read this?" links, built on this device from each person's own services.
// Links are IMDb ids when we have them, otherwise searches by title, so they never go stale or need an API key.

export type ServicePrefs = {
  country: string;     // JustWatch region
  video: string[];     // streaming services to show for films and TV
  music: string[];     // music services to show for tracks, albums, artists and podcasts
  library: string;     // Libby library key, the short name in your library's Libby address ('' = none)
  audible: boolean;
  amazon: boolean;
};

export const COUNTRIES = [
  { id: 'us', label: 'United States' }, { id: 'gb', label: 'United Kingdom' }, { id: 'ca', label: 'Canada' },
  { id: 'au', label: 'Australia' }, { id: 'ie', label: 'Ireland' }, { id: 'de', label: 'Germany' }, { id: 'fr', label: 'France' },
] as const;

const enc = encodeURIComponent;
type Builder = (q: string, country: string) => string;

// Only services with a stable web search address are listed. JustWatch covers the rest.
export const VIDEO_SERVICES: { id: string; label: string; url: Builder }[] = [
  { id: 'netflix', label: 'Netflix', url: (q) => `https://www.netflix.com/search?q=${enc(q)}` },
  { id: 'prime', label: 'Prime Video', url: (q) => `https://www.amazon.com/s?k=${enc(q)}&i=instant-video` },
  { id: 'youtube', label: 'YouTube', url: (q) => `https://www.youtube.com/results?search_query=${enc(q)}` },
  { id: 'hbomax', label: 'HBO Max', url: (q) => `https://www.hbomax.com/search?q=${enc(q)}` },
  { id: 'disney', label: 'Disney+', url: (q) => `https://www.disneyplus.com/search?q=${enc(q)}` },
  { id: 'hulu', label: 'Hulu', url: (q) => `https://www.hulu.com/search?q=${enc(q)}` },
  { id: 'peacock', label: 'Peacock', url: (q) => `https://www.peacocktv.com/search?q=${enc(q)}` },
  { id: 'paramount', label: 'Paramount+', url: (q) => `https://www.paramountplus.com/search/?q=${enc(q)}` },
  { id: 'appletv', label: 'Apple TV', url: (q, c) => `https://tv.apple.com/${c}/search?term=${enc(q)}` },
];
export const MUSIC_SERVICES: { id: string; label: string; url: Builder }[] = [
  { id: 'spotify', label: 'Spotify', url: (q) => `https://open.spotify.com/search/${enc(q)}` },
  { id: 'tidal', label: 'Tidal', url: (q) => `https://tidal.com/search?q=${enc(q)}` },
  { id: 'apple', label: 'Apple Music', url: (q, c) => `https://music.apple.com/${c}/search?term=${enc(q)}` },
  { id: 'ytmusic', label: 'YouTube Music', url: (q) => `https://music.youtube.com/search?q=${enc(q)}` },
  // Where DJ sets, radio shows and tracks that aren't on the big services usually live.
  { id: 'soundcloud', label: 'SoundCloud', url: (q) => `https://soundcloud.com/search?q=${enc(q)}` },
  { id: 'mixcloud', label: 'Mixcloud', url: (q) => `https://www.mixcloud.com/search/?q=${enc(q)}` },
];

// Services Q knows by address, so a pasted or looked-up link shows the service's name instead of "Website".
// The key is the name the lookup step uses in an item's links (links.soundcloud, links.apple_music…).
const KNOWN_HOSTS: { key: string; label: string; host: RegExp }[] = [
  { key: 'soundcloud', label: 'SoundCloud', host: /^(www\.|m\.|on\.)?soundcloud\.com$|^snd\.sc$/ },
  { key: 'mixcloud', label: 'Mixcloud', host: /^(www\.|m\.)?mixcloud\.com$/ },
  { key: 'spotify', label: 'Spotify', host: /^open\.spotify\.com$|^spotify\.link$/ },
  { key: 'apple_music', label: 'Apple Music', host: /^(geo\.)?music\.apple\.com$/ },
  { key: 'tidal', label: 'Tidal', host: /^(listen\.)?tidal\.com$/ },
  { key: 'ytmusic', label: 'YouTube Music', host: /^music\.youtube\.com$/ },
  { key: 'bandcamp', label: 'Bandcamp', host: /^([a-z0-9-]+\.)?bandcamp\.com$/ },
  { key: 'youtube', label: 'YouTube', host: /^(www\.|m\.)?youtube\.com$|^youtu\.be$/ },
];
// The search services above use different ids for the same thing as the lookup step's link names.
const SAME_SERVICE: Record<string, string> = { apple: 'apple_music' };

// Which known service an address belongs to, or null. Only https and http links count.
export function serviceOf(href: string | null | undefined): { key: string; label: string } | null {
  try {
    const u = new URL(href ?? '');
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase();
    const s = KNOWN_HOSTS.find((k) => k.host.test(host));
    return s ? { key: s.key, label: s.label } : null;
  } catch { return null; }
}

// The label for one of an item's own links: its service when Q knows the address, else a tidy version of its key.
export function linkLabel(key: string, href: string): string {
  const s = serviceOf(href);
  if (s) return s.label;
  const named = KNOWN_HOSTS.find((k) => k.key === key);
  if (named) return named.label;
  if (key === 'open') return 'Website';
  return key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
}

// The item's own address and stored links, labelled, with repeats of the same address dropped.
export function ownLinks(item: Pick<Item, 'url' | 'links'>): MediaLink[] {
  const seen = new Set<string>();
  const out: MediaLink[] = [];
  for (const [k, href] of Object.entries({ ...(item.url ? { open: item.url } : {}), ...(item.links ?? {}) })) {
    if (!href || seen.has(href)) continue;
    seen.add(href);
    out.push({ label: linkLabel(k, href), href });
  }
  return out;
}

export const DEFAULT_SERVICES: ServicePrefs = { country: 'us', video: ['netflix', 'prime'], music: ['spotify'], library: '', audible: true, amazon: true };
const KEY = 'q.services';

export function loadServices(): ServicePrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return raw && typeof raw === 'object' ? { ...DEFAULT_SERVICES, ...raw } : DEFAULT_SERVICES;
  } catch { return DEFAULT_SERVICES; }
}
export function saveServices(p: ServicePrefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: the choice just won't be remembered */ }
}

export type MediaLink = { label: string; href: string };
export type MediaSection = { title: 'Watch' | 'Listen' | 'Read'; links: MediaLink[] };

const clean = (s: string | null | undefined) => (s ?? '').trim();

// Library keys are a single word like "sfpl"; anything else would build a broken address.
export const validLibrary = (key: string) => /^[a-z0-9][a-z0-9-]{0,40}$/i.test(key.trim());

export function mediaLinks(item: Pick<Item, 'kind' | 'title' | 'creator' | 'year' | 'imdb_id' | 'openlibrary_work_id' | 'url' | 'links'>, p: ServicePrefs): MediaSection | null {
  const title = clean(item.title);
  if (!title) return null;
  const by = clean(item.creator);
  const country = (p.country || 'us').toLowerCase();

  if (item.kind === 'film' || item.kind === 'tv') {
    const q = item.year ? `${title} ${item.year}` : title;
    const id = clean(item.imdb_id);
    const links: MediaLink[] = [
      { label: 'IMDb', href: /^tt\d+$/.test(id) ? `https://www.imdb.com/title/${id}/` : `https://www.imdb.com/find/?q=${enc(q)}&s=tt` },
      { label: 'Where to stream', href: `https://www.justwatch.com/${country}/search?q=${enc(title)}` },
      ...VIDEO_SERVICES.filter((s) => p.video.includes(s.id)).map((s) => ({ label: s.label, href: s.url(q, country) })),
    ];
    return { title: 'Watch', links };
  }

  if (['track', 'album', 'artist', 'podcast'].includes(item.kind)) {
    const q = item.kind === 'artist' || !by || title.toLowerCase().includes(by.toLowerCase()) ? title : `${title} ${by}`;
    // Skip a search on a service the item already links to directly (a pasted SoundCloud set, a looked-up Apple Music page).
    const direct = new Set(ownLinks(item).map((l) => serviceOf(l.href)?.key).filter(Boolean));
    const chosen = MUSIC_SERVICES.filter((s) => p.music.includes(s.id) && !direct.has(SAME_SERVICE[s.id] ?? s.id));
    // Nothing points anywhere to play it yet (often a DJ set or a radio show), so also look where those usually live.
    const fallback = direct.size === 0 ? MUSIC_SERVICES.filter((s) => (s.id === 'soundcloud' || s.id === 'mixcloud') && !p.music.includes(s.id)) : [];
    return { title: 'Listen', links: [...chosen, ...fallback].map((s) => ({ label: s.label, href: s.url(q, country) })) };
  }

  if (item.kind === 'book') {
    const q = by ? `${title} ${by}` : title;
    const work = clean(item.openlibrary_work_id);
    const links: MediaLink[] = [];
    if (validLibrary(p.library)) links.push({ label: 'Borrow on Libby', href: `https://libbyapp.com/search/${p.library.trim().toLowerCase()}/search/query-${enc(q)}/page-1` });
    if (p.audible) links.push({ label: 'Audible', href: `https://www.audible.com/search?keywords=${enc(q)}` });
    if (p.amazon) links.push({ label: 'Amazon', href: `https://www.amazon.com/s?k=${enc(q)}&i=stripbooks` });
    links.push({ label: 'Open Library', href: /^OL\d+W$/.test(work) ? `https://openlibrary.org/works/${work}` : `https://openlibrary.org/search?q=${enc(q)}` });
    return { title: 'Read', links };
  }
  return null;
}
