import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { api, groups as groupsApi } from './lib/api';
import { inSources, loadPrefs, savePrefs, sortItems, topicLabel } from './lib/queue';
import { QueueControls } from './components/QueueControls';
import { TABS } from './lib/tabs';
import { SignIn } from './components/SignIn';
import { ItemCard } from './components/ItemCard';
import { ItemDetail } from './components/ItemDetail';
import { Settings } from './components/Settings';
import { Groups } from './components/Groups';
import { Add } from './components/Add';
import { SendToQ } from './components/SendToQ';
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
export default function App() {
    const [session, setSession] = useState(undefined);
    const [view, setView] = useState(fromShare ? { kind: 'add' } : { kind: 'tab', tab: 'places' });
    const [status, setStatus] = useState('to_do');
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(null);
    const [prefs, setPrefs] = useState(loadPrefs);
    const [groups, setGroups] = useState([]);
    const [topic, setTopic] = useState(null);
    const updatePrefs = (p) => { setPrefs(p); savePrefs(p); };
    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => setSession(data.session));
        const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
        return () => data.subscription.unsubscribe();
    }, []);
    const load = useCallback(async () => {
        if (!session || view.kind === 'settings' || view.kind === 'add')
            return;
        setError('');
        try {
            setData(view.kind === 'tab' ? await api.pile(view.tab, status) : await api.search(view.q));
        }
        catch (e) {
            setError(e.message);
            setData(null);
        }
    }, [session, view, status]);
    useEffect(() => { load(); }, [load]);
    useEffect(() => { if (session)
        groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, [session, view.kind]);
    const page = view.kind === 'tab' ? view.tab : 'default';
    useEffect(() => { document.body.dataset.page = page; }, [page]);
    if (session === undefined)
        return null;
    if (!session)
        return _jsx(SignIn, {});
    async function setItemStatus(id, s) {
        await api.setStatus(id, s).catch((e) => setError(e.message));
        load();
    }
    const card = (i) => _jsx(ItemCard, { item: i, onOpen: () => setOpen(i.id), onStatus: (s) => setItemStatus(i.id, s) }, i.id);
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
    const queued = sortItems((data?.items ?? []).filter((i) => inSources(i, sources)), prefs.sort);
    // Products can be narrowed by topic (home, garden, tech…), counted from what's in view.
    const showTopics = view.kind === 'tab' && view.tab === 'products';
    const topicCounts = new Map();
    if (showTopics)
        for (const i of queued)
            for (const t of i.topics ?? [])
                topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
    const activeTopic = showTopics && topic && topicCounts.has(topic) ? topic : null;
    const filtered = activeTopic ? queued.filter((i) => i.topics?.includes(activeTopic)) : queued;
    // Done items stay on the To do list, below everything still to do.
    const items = [...filtered.filter((i) => i.status !== 'done'), ...filtered.filter((i) => i.status === 'done')];
    return (_jsxs("div", { className: "mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg tablet:px-lg desktop:px-xl", children: [_jsxs("header", { className: "flex flex-wrap items-center gap-md", children: [_jsx("button", { onClick: () => setView({ kind: 'tab', tab: 'places' }), className: "text-[48px] leading-none font-black tracking-[-2px]", "aria-label": "Q home", children: "Q" }), _jsx("form", { className: "order-last basis-full tablet:order-none tablet:basis-auto tablet:flex-1", role: "search", onSubmit: (e) => { e.preventDefault(); if (query.trim())
                            setView({ kind: 'search', q: query.trim() }); }, children: _jsx("input", { value: query, onChange: (e) => setQuery(e.target.value), placeholder: "Search titles, places, tags, captions", "aria-label": "Search", className: "h-10 w-full rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" }) }), _jsx("button", { onClick: () => setView({ kind: 'add' }), "aria-current": view.kind === 'add' ? 'page' : undefined, className: "ml-auto h-8 rounded-sm bg-[var(--fg)] px-md text-sm font-medium text-[var(--ground)] tablet:ml-0", children: "Add" }), _jsx("button", { onClick: () => setView({ kind: 'settings' }), className: "text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Settings" }), _jsx("button", { onClick: () => supabase.auth.signOut(), className: "text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Sign out" })] }), _jsx("nav", { "aria-label": "Tabs", className: "-mx-md overflow-x-auto px-md", children: _jsx("ul", { className: "flex gap-lg whitespace-nowrap", children: TABS.map((t) => {
                        const active = view.kind === 'tab' && view.tab === t.id;
                        return (_jsx("li", { children: _jsx("button", { onClick: () => setView({ kind: 'tab', tab: t.id }), "aria-current": active ? 'page' : undefined, className: `pb-xs text-lg transition-colors duration-200 ${active ? 'border-b-2 border-[var(--label)] font-medium' : 'text-[var(--fg-2)] hover:text-[var(--fg)]'}`, children: t.label }) }, t.id));
                    }) }) }), (view.kind === 'tab' || view.kind === 'search') && (_jsxs("div", { className: "flex flex-wrap items-center justify-between gap-sm", children: [view.kind === 'tab' ? (_jsx("div", { className: "flex gap-sm", role: "group", "aria-label": "Status", children: ['to_do', 'done', 'dismissed'].map((s) => (_jsx("button", { onClick: () => setStatus(s), "aria-pressed": status === s, className: `h-8 rounded-sm px-md text-sm ${status === s ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: s === 'to_do' ? 'To do' : s === 'done' ? 'Done' : 'Skipped' }, s))) })) : _jsx("span", {}), _jsx(QueueControls, { groups: groups, sources: sources, sort: prefs.sort, onSources: (next) => updatePrefs({ ...prefs, sources: next }), onSort: (sort) => updatePrefs({ ...prefs, sort }) })] })), showTopics && topicCounts.size > 0 && (_jsx("div", { className: "-mx-md overflow-x-auto px-md", children: _jsx("div", { className: "flex gap-sm whitespace-nowrap", role: "group", "aria-label": "Product topics", children: [[null, queued.length], ...[...topicCounts.entries()].sort((a, b) => topicLabel(a[0]).localeCompare(topicLabel(b[0])))].map(([t, n]) => (_jsxs("button", { onClick: () => setTopic(t), "aria-pressed": activeTopic === t, className: `h-8 shrink-0 rounded-sm px-md text-sm ${activeTopic === t ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: [t ? topicLabel(t) : 'All', " ", _jsx("span", { className: "opacity-70", children: n })] }, t ?? 'all'))) }) })), error && _jsx("p", { role: "alert", className: "rounded-sm bg-[var(--panel)] p-md", children: error }), _jsxs("main", { className: "flex flex-col gap-xl", children: [view.kind === 'settings' && _jsxs(_Fragment, { children: [_jsx(Groups, {}), _jsx(Settings, {}), _jsx(SendToQ, {})] }), view.kind === 'add' && _jsx(Add, { fromShare: fromShare }), view.kind === 'search' && (_jsxs(_Fragment, { children: [_jsxs("h2", { className: "text-[32px] font-light tracking-[-1px]", children: [items.length, " ", items.length === 1 ? 'result' : 'results', " for \u201C", view.q, "\u201D"] }), TABS.filter((t) => items.some((i) => i.tab === t.id)).map((t) => (_jsxs("section", { className: "flex flex-col gap-md", children: [_jsx("h3", { className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: t.label }), grid(items.filter((i) => i.tab === t.id))] }, t.id)))] })), view.kind === 'tab' && data && (items.length === 0
                        ? _jsx("p", { className: "text-lg text-[var(--fg-2)]", children: "Nothing here yet." })
                        : view.tab === 'travel' ? travel(items) : grid(items))] }), open && _jsx(ItemDetail, { id: open, onClose: () => setOpen(null), onChanged: load })] }));
}
