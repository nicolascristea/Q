import { TABS } from './tabs';
const PAGE_SLUGS = { help: { kind: 'help' }, shared: { kind: 'groups' }, account: { kind: 'profile' } };
export const HOME = { kind: 'tab', tab: 'places' };
function slugOf(p) {
    if (p.kind === 'tab')
        return p.tab;
    return p.kind === 'groups' ? 'shared' : p.kind === 'profile' ? 'account' : 'help';
}
export function hashFor(l) {
    const params = new URLSearchParams();
    if (l.open)
        params.set('item', l.open);
    if (l.search)
        params.set('q', l.search);
    const qs = params.toString();
    return `#/${slugOf(l.page)}${qs ? `?${qs}` : ''}`;
}
// Read the screen from the address, for a fresh load or a pasted link.
export function readHash(hash = window.location.hash) {
    const [path, qs = ''] = hash.replace(/^#\/?/, '').split('?');
    const params = new URLSearchParams(qs);
    const page = PAGE_SLUGS[path] ?? (TABS.some((t) => t.id === path) ? { kind: 'tab', tab: path } : HOME);
    return { page, open: params.get('item'), search: params.get('q'), adding: false };
}
export function samePage(a, b) {
    return a.kind === b.kind && (a.kind !== 'tab' || a.tab === b.tab);
}
export function current() {
    const s = window.history.state;
    return s && typeof s === 'object' && 'page' in s ? s : null;
}
// Remember how far down the screen was, so stepping back lands in the same place.
function stampScroll() {
    const s = current();
    if (s)
        window.history.replaceState({ ...s, scrollY: window.scrollY }, '', window.location.href);
}
export function push(l) {
    stampScroll();
    const depth = (current()?.depth ?? 0) + 1;
    window.history.pushState({ ...l, depth }, '', hashFor(l));
}
export function replace(l) {
    const depth = current()?.depth ?? 0;
    window.history.replaceState({ ...l, depth }, '', hashFor(l));
}
