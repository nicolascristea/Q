export const COUNTRIES = [
    { id: 'us', label: 'United States' }, { id: 'gb', label: 'United Kingdom' }, { id: 'ca', label: 'Canada' },
    { id: 'au', label: 'Australia' }, { id: 'ie', label: 'Ireland' }, { id: 'de', label: 'Germany' }, { id: 'fr', label: 'France' },
];
const enc = encodeURIComponent;
// Only services with a stable web search address are listed. JustWatch covers the rest.
export const VIDEO_SERVICES = [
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
export const MUSIC_SERVICES = [
    { id: 'spotify', label: 'Spotify', url: (q) => `https://open.spotify.com/search/${enc(q)}` },
    { id: 'tidal', label: 'Tidal', url: (q) => `https://tidal.com/search?q=${enc(q)}` },
    { id: 'apple', label: 'Apple Music', url: (q, c) => `https://music.apple.com/${c}/search?term=${enc(q)}` },
    { id: 'ytmusic', label: 'YouTube Music', url: (q) => `https://music.youtube.com/search?q=${enc(q)}` },
];
export const DEFAULT_SERVICES = { country: 'us', video: ['netflix', 'prime'], music: ['spotify'], library: '', audible: true, amazon: true };
const KEY = 'q.services';
export function loadServices() {
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        return raw && typeof raw === 'object' ? { ...DEFAULT_SERVICES, ...raw } : DEFAULT_SERVICES;
    }
    catch {
        return DEFAULT_SERVICES;
    }
}
export function saveServices(p) {
    try {
        localStorage.setItem(KEY, JSON.stringify(p));
    }
    catch { /* private mode: the choice just won't be remembered */ }
}
const clean = (s) => (s ?? '').trim();
// Library keys are a single word like "sfpl"; anything else would build a broken address.
export const validLibrary = (key) => /^[a-z0-9][a-z0-9-]{0,40}$/i.test(key.trim());
export function mediaLinks(item, p) {
    const title = clean(item.title);
    if (!title)
        return null;
    const by = clean(item.creator);
    const country = (p.country || 'us').toLowerCase();
    if (item.kind === 'film' || item.kind === 'tv') {
        const q = item.year ? `${title} ${item.year}` : title;
        const id = clean(item.imdb_id);
        const links = [
            { label: 'IMDb', href: /^tt\d+$/.test(id) ? `https://www.imdb.com/title/${id}/` : `https://www.imdb.com/find/?q=${enc(q)}&s=tt` },
            { label: 'Where to stream', href: `https://www.justwatch.com/${country}/search?q=${enc(title)}` },
            ...VIDEO_SERVICES.filter((s) => p.video.includes(s.id)).map((s) => ({ label: s.label, href: s.url(q, country) })),
        ];
        return { title: 'Watch', links };
    }
    if (['track', 'album', 'artist', 'podcast'].includes(item.kind)) {
        const q = item.kind === 'artist' || !by ? title : `${title} ${by}`;
        return { title: 'Listen', links: MUSIC_SERVICES.filter((s) => p.music.includes(s.id)).map((s) => ({ label: s.label, href: s.url(q, country) })) };
    }
    if (item.kind === 'book') {
        const q = by ? `${title} ${by}` : title;
        const work = clean(item.openlibrary_work_id);
        const links = [];
        if (validLibrary(p.library))
            links.push({ label: 'Borrow on Libby', href: `https://libbyapp.com/search/${p.library.trim().toLowerCase()}/search/query-${enc(q)}/page-1` });
        if (p.audible)
            links.push({ label: 'Audible', href: `https://www.audible.com/search?keywords=${enc(q)}` });
        if (p.amazon)
            links.push({ label: 'Amazon', href: `https://www.amazon.com/s?k=${enc(q)}&i=stripbooks` });
        links.push({ label: 'Open Library', href: /^OL\d+W$/.test(work) ? `https://openlibrary.org/works/${work}` : `https://openlibrary.org/search?q=${enc(q)}` });
        return { title: 'Read', links };
    }
    return null;
}
