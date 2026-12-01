export const SORTS = [
    { id: 'date', label: 'Newest' },
    { id: 'oldest', label: 'Oldest' },
    { id: 'alpha', label: 'A to Z' },
    { id: 'added_by', label: 'From' },
];
// Who put this in front of you: you, if it's in your own pile and nobody else shared it, else the first other sharer.
export function addedBy(item) {
    const other = item.shares?.find((s) => !s.mine);
    if (item.saved && !other)
        return 'You';
    return other?.by ?? item.shares?.[0]?.by ?? 'You';
}
export function inSources(item, sources) {
    if (sources.length === 0)
        return true;
    if (sources.includes('mine') && item.saved)
        return true;
    return !!item.shares?.some((s) => sources.includes(s.group_id));
}
export function sortItems(items, sort) {
    const byTitle = (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    const byDate = (a, b) => (b.last_seen ?? '').localeCompare(a.last_seen ?? '');
    const copy = [...items];
    if (sort === 'alpha')
        return copy.sort(byTitle);
    if (sort === 'oldest')
        return copy.sort((a, b) => byDate(b, a));
    if (sort === 'added_by') {
        return copy.sort((a, b) => {
            const [x, y] = [addedBy(a), addedBy(b)];
            if (x !== y)
                return x === 'You' ? -1 : y === 'You' ? 1 : x.localeCompare(y);
            return byDate(a, b);
        });
    }
    return copy.sort(byDate);
}
// Remembered per browser so the pile opens the way you left it.
export function loadPrefs() {
    try {
        const raw = JSON.parse(localStorage.getItem('q-queue') ?? '{}');
        return {
            sources: Array.isArray(raw.sources) ? raw.sources.filter((s) => typeof s === 'string') : [],
            sort: SORTS.some((s) => s.id === raw.sort) ? raw.sort : 'date',
        };
    }
    catch {
        return { sources: [], sort: 'date' };
    }
}
export function savePrefs(p) {
    try {
        localStorage.setItem('q-queue', JSON.stringify(p));
    }
    catch { /* private mode */ }
}
// Types (and product topics) come from the daily run as snake_case; show them as words.
const LABELS = {
    diy: 'DIY', food_drink: 'Food & drink', ai: 'AI', ai_work: 'AI & work', scifi: 'Sci-fi', hiphop: 'Hip-hop',
    maps_data: 'Maps & data', music_video: 'Music video', nonfiction: 'Non-fiction', dev: 'Dev', howto: 'How-to',
};
export function facetLabel(t) {
    if (t === UNTYPED)
        return 'Other';
    return LABELS[t] ?? t.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}
// Things the daily run gave no type (or, in Products, no topic) still get a row in the filter, so they can be shown or hidden too.
export const UNTYPED = '_other';
// Tabs that filter on topic (what it's about) rather than type.
export const TOPIC_TABS = ['products', 'apps', 'tips'];
// What a tab's chips filter on: topics for products, apps and tips, the item's type everywhere else.
export function facets(item, tab) {
    if (tab && TOPIC_TABS.includes(tab))
        return item.topics?.length ? item.topics : [UNTYPED];
    return item.subtype ? [item.subtype] : [UNTYPED];
}
