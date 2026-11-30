export const RADII = [5, 10, 25, 50, 100, 250];
export function miles(a, b) {
    const r = (d) => (d * Math.PI) / 180;
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
    return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
// Miles from the chosen origin to the item, or null when either end has no known position.
export function distanceTo(item, origin, homes, here) {
    if (origin === 'nearest')
        return item.miles ?? null;
    if (item.lat == null || item.lng == null)
        return null;
    const from = origin === 'here' ? here : homes.find((h) => h.id === origin.home) ?? null;
    return from ? miles(from, { lat: item.lat, lng: item.lng }) : null;
}
export function loadDistance() {
    try {
        const raw = JSON.parse(localStorage.getItem('q-distance') ?? '{}');
        const o = raw.origin;
        return {
            // "here" needs a fresh permission each visit, so it never starts selected.
            origin: o && typeof o === 'object' && typeof o.home === 'string' ? { home: o.home } : 'nearest',
            radius: RADII.includes(raw.radius) ? raw.radius : null,
        };
    }
    catch {
        return { origin: 'nearest', radius: null };
    }
}
export function saveDistance(p) {
    try {
        localStorage.setItem('q-distance', JSON.stringify(p.origin === 'here' ? { ...p, origin: 'nearest' } : p));
    }
    catch { /* private mode */ }
}
