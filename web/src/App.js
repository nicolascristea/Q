import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { api, account, groups as groupsApi } from './lib/api';
import { facetLabel, facets, inSources, SORTS, loadPrefs, savePrefs, sortItems } from './lib/queue';
import { FilterMenu } from './components/FilterMenu';
import { ShowingLine } from './components/ShowingLine';
import { Popover } from './components/Popover';
import { Onboarding } from './components/Onboarding';
import { EventCalendar } from './components/EventCalendar';
import { locateMissing } from './lib/geocode';
import { BottomNav } from './components/BottomNav';
import { AddSheet } from './components/AddSheet';
import { BacklogToast } from './components/BacklogToast';
import { Avatar, HelpButton, GroupsButton, initials } from './components/TopBarIcons';
import { countOf, sentence, TABS } from './lib/tabs';
import { SignIn } from './components/SignIn';
import { ItemCard } from './components/ItemCard';
import { ItemDetail } from './components/ItemDetail';
import { Profile } from './components/Profile';
import { Groups } from './components/Groups';
import { Help } from './components/Help';
import { Logo, LogoSpinner } from './components/Logo';
import { PullToRefresh } from './components/PullToRefresh';
import { CardSkeletons, Message, Skeleton, ghost, solid } from './components/ui';
import { DistanceFilter } from './components/DistanceFilter';
import { distanceTo, loadDistance, saveDistance } from './lib/distance';
const fromShare = new URLSearchParams(window.location.search).has('share');
// A trip's name: the most common region in its stops' addresses (second-to-last address part).
function tripName(items) {
    const counts = new Map();
    for (const i of items) {
        const parts = (i.address ?? '').split(',').map((s) => s.trim()).filter(Boolean);
        const region = parts.at(-2) ?? parts.at(-1);
        if (region)
            counts.set(region, (counts.get(region) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? items[0]?.title ?? 'Trip';
}
// What an empty list says: "No books to read yet".
function emptyText(tab) {
    const many = TABS.find((t) => t.id === tab)?.many ?? 'things';
    return `No ${many} yet`;
}
export default function App() {
    const [session, setSession] = useState(undefined);
    const [view, setView] = useState({ kind: 'tab', tab: 'places' });
    const [data, setData] = useState(null);
    // Which list the data belongs to, so switching tabs shows a skeleton instead of the last tab's things.
    const [loadedKey, setLoadedKey] = useState('');
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [searching, setSearching] = useState(false);
    // Where the + sits on screen, so the Add sheet can grow out of it. Something shared from another app opens it straight away.
    const [adding, setAdding] = useState(fromShare ? { x: window.innerWidth / 2, y: window.innerHeight - 58 } : null);
    const [open, setOpen] = useState(null);
    // Bumped when the detail sheet changes something, so Account › Activity can reload.
    const [version, setVersion] = useState(0);
    const [homes, setHomes] = useState([]);
    const [me, setMe] = useState(null);
    const [here, setHere] = useState(null);
    const [distance, setDistance] = useState(loadDistance);
    const updateDistance = (d) => { setDistance(d); saveDistance(d); };
    const [prefs, setPrefs] = useState(loadPrefs);
    const [groups, setGroups] = useState([]);
    const [pickedTypes, setPickedTypes] = useState([]);
    // Events can be read as a list or as a calendar of what's coming up. Remembered on this device.
    const [eventView, setEventView] = useState(() => {
        try {
            return localStorage.getItem('q-event-view') === 'calendar' ? 'calendar' : 'list';
        }
        catch {
            return 'list';
        }
    });
    const pickEventView = (v) => { setEventView(v); try {
        localStorage.setItem('q-event-view', v);
    }
    catch { /* private mode */ } };
    const updatePrefs = (p) => { setPrefs(p); savePrefs(p); };
    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session));
        const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
        return () => data.subscription.unsubscribe();
    }, []);
    // The item lists (a tab or a search) get the tabs, filters and the Add/Search bar; Help, Shared Qs and Account don't (tap the Q to go home).
    const listing = view.kind === 'tab' || view.kind === 'search';
    const load = useCallback(async () => {
        if (!session || !listing)
            return;
        setError('');
        const key = view.kind === 'tab' ? view.tab : `q:${view.q}`;
        try {
            setData(view.kind === 'tab' ? await api.pile(view.tab) : await api.search(view.q));
            setLoadedKey(key);
        }
        catch (e) {
            setError(navigator.onLine ? e.message : 'offline');
            setData(null);
        }
    }, [session, view, listing]);
    useEffect(() => { load(); }, [load]);
    // Places and events without a position get one from this browser, a few at a time, so the distance filter can use them.
    useEffect(() => {
        if (!data)
            return;
        let live = true;
        locateMissing(data.items).then((n) => { if (n && live)
            load(); });
        return () => { live = false; };
    }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { if (session)
        groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, [session, view.kind]);
    const loadMe = useCallback(() => {
        if (session)
            account.me().then((m) => { setMe(m); setHomes(m.homes); }).catch(() => setHomes([]));
    }, [session]);
    useEffect(() => { loadMe(); }, [loadMe, view.kind]);
    // A type filter belongs to one list; clear it when you move to another tab or search.
    const viewKey = view.kind === 'tab' ? view.tab : view.kind === 'search' ? `q:${view.q}` : view.kind;
    const loading = listing && !error && loadedKey !== viewKey;
    useEffect(() => { setPickedTypes([]); }, [viewKey]);
    // Sign-in, the welcome and the top-nav pages (Help, Shared Qs, Account) are slate; each tab has its own colour.
    const page = !session || me?.member.onboarded_at === null || (view.kind !== 'tab' && view.kind !== 'search') ? 'account' : view.kind === 'tab' ? view.tab : 'default';
    useEffect(() => { document.body.dataset.page = page; }, [page]);
    if (session === undefined)
        return _jsx("main", { className: "flex min-h-screen items-center justify-center", children: _jsx(LogoSpinner, { size: 64 }) });
    if (!session)
        return _jsx(SignIn, {});
    // First run. (An older API that doesn't send onboarded_at never triggers it.)
    if (me && me.member.onboarded_at === null) {
        return _jsx(Onboarding, { initial: { first: me.member.first_name ?? '', last: me.member.last_name ?? '' }, onDone: loadMe });
    }
    const email = session.user.email ?? '';
    const fullName = [me?.member.first_name, me?.member.last_name].filter(Boolean).join(' ') || me?.member.display_name || email;
    const card = (i) => _jsx(ItemCard, { item: i, onOpen: () => setOpen(i.id) }, i.id);
    const grid = (items) => (_jsx("div", { className: "grid grid-cols-1 gap-md min-[400px]:grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4", children: items.map(card) }));
    function travel(items) {
        const byId = new Map(items.map((i) => [i.id, i]));
        const tripOf = new Map();
        for (const ids of data?.trips ?? []) {
            const members = ids.map((id) => byId.get(id)).filter((x) => !!x);
            for (const m of members)
                tripOf.set(m.id, members);
        }
        const sections = [
            { title: 'Road trips', items: items.filter((i) => i.travel === 'road_trip') },
            { title: 'Far away', items: items.filter((i) => i.travel === 'far_away') },
        ];
        return sections.filter((s) => s.items.length > 0).map((s) => {
            const seen = new Set();
            const groups = [];
            for (const i of s.items) {
                if (seen.has(i.id))
                    continue;
                const g = (tripOf.get(i.id) ?? [i]).filter((x) => s.items.includes(x));
                g.forEach((x) => seen.add(x.id));
                groups.push(g);
            }
            return (_jsxs("section", { className: "flex flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: s.title }), groups.map((g) => (_jsxs("div", { className: "flex flex-col gap-sm", children: [g.length > 1 && _jsxs("h3", { className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: [tripName(g), " \u00B7 ", g.length, " stops"] }), grid(g)] }, g[0].id)))] }, s.title));
        });
    }
    // Drop selections for groups you're no longer in, then filter and sort on this device.
    const sources = prefs.sources.filter((s) => s === 'mine' || groups.some((g) => g.id === s));
    const inSource = (data?.items ?? []).filter((i) => inSources(i, sources));
    // Distance applies only once a radius is chosen; items with no known position are left out then.
    const radius = distance.radius;
    const originOk = distance.origin !== 'here' || here !== null;
    const nearby = radius != null && originOk
        ? inSource.filter((i) => { const d = distanceTo(i, distance.origin, homes, here); return d != null && d <= radius; })
        : inSource;
    const noPosition = radius != null && originOk ? inSource.filter((i) => distanceTo(i, distance.origin, homes, here) == null).length : 0;
    // Each tab can be narrowed by type (restaurant, festival, thriller…); Products by topic. Counted from what's in view.
    const tabId = view.kind === 'tab' ? view.tab : null;
    const typeCounts = new Map();
    if (tabId)
        for (const i of nearby)
            for (const t of facets(i, tabId))
                typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
    const types = [...typeCounts.entries()]
        .sort((a, b) => b[1] - a[1] || facetLabel(a[0]).localeCompare(facetLabel(b[0])))
        .map(([value, n]) => ({ value, label: facetLabel(value), n }));
    // Ticked values that no longer exist in this list (e.g. after a source change) are ignored.
    const activeTypes = pickedTypes.filter((t) => typeCounts.has(t));
    const inScope = activeTypes.length ? nearby.filter((i) => facets(i, tabId).some((f) => activeTypes.includes(f))) : nearby;
    const sorted = sortItems(inScope, prefs.sort);
    // Done and skipped things leave your own lists (they live in Account › Activity); search still finds them.
    const items = view.kind === 'tab' ? sorted.filter((i) => i.status === 'to_do') : sorted;
    // Pull down on a phone to fetch the list again, so catches filed since the page opened show up.
    // Clear every filter on this list: all types, any distance, every Q.
    const showEverything = () => { setPickedTypes([]); updateDistance({ ...distance, radius: null }); updatePrefs({ ...prefs, sources: [] }); };
    const refresh = () => Promise.all([load(), groupsApi.list().then((r) => setGroups(r.groups)).catch(() => { })]);
    return (_jsx(PullToRefresh, { onRefresh: refresh, enabled: listing && !open, children: _jsxs("div", { className: `mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg tablet:px-lg desktop:px-xl ${listing ? 'pb-[140px]' : ''}`, children: [_jsxs("div", { className: listing ? 'sticky top-0 z-20 -mx-md -mt-lg flex flex-col gap-lg bg-[var(--ground)] px-md pt-lg pb-sm tablet:-mx-lg tablet:px-lg desktop:-mx-xl desktop:px-xl' : 'contents', children: [view.kind === 'profile' ? (
                        // Account takes the whole screen; × goes home.
                        _jsx("header", { className: "flex items-center justify-end", children: _jsx("button", { onClick: () => setView({ kind: 'tab', tab: 'places' }), "aria-label": "Close account", className: "flex h-10 w-10 items-center justify-center rounded-full bg-[var(--panel)]", children: _jsx("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" }) }) }) })) : (
                        // Help on the left, the Q in the middle (home), Shared Qs and you on the right.
                        _jsxs("header", { className: "grid grid-cols-[1fr_auto_1fr] items-center", children: [_jsx("span", { className: "justify-self-start", children: _jsx(HelpButton, { onClick: () => setView({ kind: 'help' }), current: view.kind === 'help' }) }), _jsx("button", { onClick: () => setView({ kind: 'tab', tab: 'places' }), className: "leading-none", "aria-label": "Q home", children: _jsx(Logo, { size: 36 }) }), _jsxs("span", { className: "flex items-center gap-xs justify-self-end", children: [_jsx(GroupsButton, { onClick: () => setView({ kind: 'groups' }), current: view.kind === 'groups' }), _jsx("span", { className: "ml-xs", children: _jsx(Avatar, { text: initials(me?.member.first_name, me?.member.last_name, me?.member.display_name || email), name: fullName, onProfile: () => setView({ kind: 'profile' }) }) })] })] })), listing && _jsx("nav", { "aria-label": "Tabs", className: "-mx-md overflow-x-auto px-md", children: _jsx("ul", { className: "flex gap-lg whitespace-nowrap", children: TABS.map((t) => {
                                    const active = view.kind === 'tab' && view.tab === t.id;
                                    return (_jsx("li", { children: _jsx("button", { onClick: () => setView({ kind: 'tab', tab: t.id }), "aria-current": active ? 'page' : undefined, className: `pb-xs text-lg transition-colors duration-200 ${active ? 'border-b-2 border-[var(--label)] font-medium' : 'text-[var(--fg-2)] hover:text-[var(--fg)]'}`, children: t.label }) }, t.id));
                                }) }) })] }), listing && (
                // Same gap above the Showing line as below it (gap-xl here and in the page column).
                _jsxs("div", { className: "flex flex-col gap-xl", children: [_jsx("div", { className: "flex flex-wrap items-center gap-sm py-md", children: _jsxs("div", { className: "seg", children: [_jsx(FilterMenu, { types: types, heading: tabId === 'products' ? 'Topic' : 'Type', picked: pickedTypes.includes('-') ? ['-'] : activeTypes, onChange: setPickedTypes }), _jsx(DistanceFilter, { homes: homes, value: distance, onChange: updateDistance, onHere: setHere })] }) }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsxs("div", { className: `menu-row ${loading || error ? 'invisible' : ''}`, children: [_jsx(ShowingLine, { groups: groups, sources: sources, onSources: (next) => updatePrefs({ ...prefs, sources: next }), count: items.length, tab: view.kind === 'tab' ? tabId : null }), _jsx(Popover, { label: "Sort", align: "right", trigger: (open, toggle) => (_jsxs("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: "flex h-8 shrink-0 items-center gap-xs text-sm font-medium", children: [SORTS.find((o) => o.id === prefs.sort)?.label, _jsx("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) })] })), children: (close) => SORTS.map((o) => (_jsxs("button", { onClick: () => { updatePrefs({ ...prefs, sort: o.id }); close(); }, "aria-pressed": o.id === prefs.sort, className: "flex h-11 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]", children: [o.label, o.id === prefs.sort && _jsx("svg", { width: "16", height: "16", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", className: "text-[var(--label)]", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) })] }, o.id))) }), view.kind === 'tab' && view.tab === 'events' && (_jsx("div", { role: "group", "aria-label": "Show events as", className: "flex shrink-0 rounded-sm ring-1 ring-[var(--fg-2)]", children: ['list', 'calendar'].map((v) => (_jsx("button", { onClick: () => pickEventView(v), "aria-pressed": eventView === v, "aria-label": v === 'list' ? 'List' : 'Calendar', title: v === 'list' ? 'List' : 'Calendar', className: `flex h-8 w-8 items-center justify-center rounded-sm ${eventView === v ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`, children: _jsx("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", children: v === 'list'
                                                        ? _jsxs(_Fragment, { children: [_jsx("path", { d: "M9 6h11M9 12h11M9 18h11" }), _jsx("circle", { cx: "4.5", cy: "6", r: "0.6", fill: "currentColor" }), _jsx("circle", { cx: "4.5", cy: "12", r: "0.6", fill: "currentColor" }), _jsx("circle", { cx: "4.5", cy: "18", r: "0.6", fill: "currentColor" })] })
                                                        : _jsxs(_Fragment, { children: [_jsx("rect", { x: "3.5", y: "5", width: "17", height: "15.5", rx: "2" }), _jsx("path", { d: "M3.5 10h17M8 3v4M16 3v4" })] }) }) }, v))) }))] }), noPosition > 0 && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: [noPosition, " without a known location hidden while a distance is set."] })] })] })), _jsxs("main", { className: "flex flex-col gap-xl", children: [listing && error && (_jsx(Message, { role: "alert", tab: page, seed: error, title: error === 'offline' ? "You're offline" : "Couldn't load your Q", action: _jsx("button", { onClick: load, className: ghost, children: "Try again" }), children: error === 'offline' ? 'Check your connection, then try again.' : error })), loading && _jsxs(_Fragment, { children: [view.kind === 'search' && _jsx(Skeleton, { className: "h-10 w-2/3" }), _jsx(CardSkeletons, {})] }), view.kind === 'groups' && _jsx(Groups, {}), view.kind === 'profile' && _jsx(Profile, { name: { first: me?.member.first_name ?? '', last: me?.member.last_name ?? '' }, email: email, onSaved: loadMe, onSignOut: () => supabase.auth.signOut(), onOpen: setOpen, version: version }), view.kind === 'help' && _jsx(Help, {}), view.kind === 'search' && !loading && !error && (items.length === 0
                            ? _jsx(Message, { tab: "content", seed: view.q, title: _jsxs(_Fragment, { children: ["Nothing matching \u201C", view.q, "\u201D"] }), children: "Try fewer words, or a place, a person or a tag." })
                            : _jsxs(_Fragment, { children: [_jsxs("h2", { className: "text-[32px] font-light tracking-[-1px]", children: [countOf(items.length), " matching \u201C", view.q, "\u201D"] }), TABS.filter((t) => items.some((i) => i.tab === t.id)).map((t) => (_jsxs("section", { className: "flex flex-col gap-md", children: [_jsx("h3", { className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: sentence(t.many) }), grid(items.filter((i) => i.tab === t.id))] }, t.id)))] })), view.kind === 'tab' && data && !loading && (items.length === 0
                            ? (data.items.some((i) => i.status === 'to_do')
                                ? _jsxs(Message, { tab: view.tab, seed: "filtered", title: "Nothing matches these filters", action: _jsx("button", { onClick: showEverything, className: ghost, children: "Show everything" }), children: [countOf(data.items.filter((i) => i.status === 'to_do').length, view.tab), " are hidden by the type, distance or Q filters."] })
                                : _jsx(Message, { tab: view.tab, seed: "empty", title: emptyText(view.tab), action: _jsx("button", { onClick: () => setAdding({ x: window.innerWidth / 2 - 62, y: window.innerHeight - 58 }), className: solid, children: "Add something" }), children: "Paste a link or a screenshot, and Q works out what it is." }))
                            : view.tab === 'travel' ? travel(items)
                                : view.tab === 'events' && eventView === 'calendar' ? _jsx(EventCalendar, { items: items, onOpen: setOpen })
                                    : grid(items))] }), listing && _jsx(BottomNav, { searching: searching, query: query, onQuery: setQuery, onSearchOpen: () => setSearching(true), onSearch: () => { if (query.trim())
                        setView({ kind: 'search', q: query.trim() }); }, onClose: () => { setSearching(false); setQuery(''); if (view.kind === 'search')
                        setView({ kind: 'tab', tab: 'places' }); }, onAdd: (at) => { setSearching(false); setAdding(at); } }), !adding && _jsx(BacklogToast, { onFinished: load }), adding && _jsx(AddSheet, { origin: adding, fromShare: fromShare, onClose: () => setAdding(null) }), open && _jsx(ItemDetail, { id: open, onClose: () => setOpen(null), onChanged: () => { load(); setVersion((v) => v + 1); } })] }) }));
}
