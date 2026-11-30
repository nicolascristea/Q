import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { api, account, groups as groupsApi, type Home, type Item, type PileResponse } from './lib/api';
import { facetLabel, facets, inSources, loadPrefs, savePrefs, sortItems, type Sort, type Sources } from './lib/queue';
import { QueueControls } from './components/QueueControls';
import { TABS, type TabId } from './lib/tabs';
import { SignIn } from './components/SignIn';
import { ItemCard } from './components/ItemCard';
import { ItemDetail } from './components/ItemDetail';
import { Settings } from './components/Settings';
import { Groups } from './components/Groups';
import { Add } from './components/Add';
import { SendToQ } from './components/SendToQ';
import { Services } from './components/Services';
import { Logo, LogoSpinner } from './components/Logo';
import { TagChips } from './components/TagChips';
import { DistanceFilter } from './components/DistanceFilter';
import { distanceTo, loadDistance, saveDistance, type DistancePrefs, type Point } from './lib/distance';

type View = { kind: 'tab'; tab: TabId } | { kind: 'search'; q: string } | { kind: 'settings' } | { kind: 'add' };

const fromShare = new URLSearchParams(window.location.search).has('share');

// A trip's name: the most common region in its stops' addresses (second-to-last address part).
function tripName(items: Item[]): string {
  const counts = new Map<string, number>();
  for (const i of items) {
    const parts = (i.address ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const region = parts.at(-2) ?? parts.at(-1);
    if (region) counts.set(region, (counts.get(region) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? items[0]?.title ?? 'Trip';
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [view, setView] = useState<View>(fromShare ? { kind: 'add' } : { kind: 'tab', tab: 'places' });
  const [status, setStatus] = useState<Item['status']>('to_do');
  const [data, setData] = useState<PileResponse | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [homes, setHomes] = useState<Home[]>([]);
  const [here, setHere] = useState<Point | null>(null);
  const [distance, setDistance] = useState(loadDistance);
  const updateDistance = (d: DistancePrefs) => { setDistance(d); saveDistance(d); };
  const [prefs, setPrefs] = useState(loadPrefs);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const updatePrefs = (p: { sources: Sources; sort: Sort }) => { setPrefs(p); savePrefs(p); };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!session || view.kind === 'settings' || view.kind === 'add') return;
    setError('');
    try {
      setData(view.kind === 'tab' ? await api.pile(view.tab, status) : await api.search(view.q));
    } catch (e) {
      setError((e as Error).message);
      setData(null);
    }
  }, [session, view, status]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (session) groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, [session, view.kind]);

  useEffect(() => { if (session) account.me().then((m) => setHomes(m.homes)).catch(() => setHomes([])); }, [session, view.kind]);

  // A tag filter belongs to one list; clear it when you move to another tab or search.
  const viewKey = view.kind === 'tab' ? view.tab : view.kind === 'search' ? `q:${view.q}` : view.kind;
  useEffect(() => { setTag(null); setTopic(null); }, [viewKey]);

  const page = view.kind === 'tab' ? view.tab : 'default';
  useEffect(() => { document.body.dataset.page = page; }, [page]);

  if (session === undefined) return <main className="flex min-h-screen items-center justify-center"><LogoSpinner size={64} /></main>;
  if (!session) return <SignIn />;

  async function setItemStatus(id: string, s: Item['status']) {
    await api.setStatus(id, s).catch((e) => setError(e.message));
    load();
  }
  const card = (i: Item) => <ItemCard key={i.id} item={i} onOpen={() => setOpen(i.id)} onTag={setTag} onStatus={(s) => setItemStatus(i.id, s)} />;
  const grid = (items: Item[]) => (
    <div className="grid grid-cols-1 gap-md min-[400px]:grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4">{items.map(card)}</div>
  );

  function travel(items: Item[]) {
    const byId = new Map(items.map((i) => [i.id, i]));
    const tripOf = new Map<string, Item[]>();
    for (const ids of data?.trips ?? []) {
      const members = ids.map((id) => byId.get(id)).filter((x): x is Item => !!x);
      for (const m of members) tripOf.set(m.id, members);
    }
    const sections: { title: string; items: Item[] }[] = [
      { title: 'Road trips', items: items.filter((i) => i.travel === 'road_trip') },
      { title: 'Far away', items: items.filter((i) => i.travel === 'far_away') },
    ];
    return sections.filter((s) => s.items.length > 0).map((s) => {
      const seen = new Set<string>();
      const groups: Item[][] = [];
      for (const i of s.items) {
        if (seen.has(i.id)) continue;
        const g = (tripOf.get(i.id) ?? [i]).filter((x) => s.items.includes(x));
        g.forEach((x) => seen.add(x.id));
        groups.push(g);
      }
      return (
        <section key={s.title} className="flex flex-col gap-lg">
          <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">{s.title}</h2>
          {groups.map((g) => (
            <div key={g[0].id} className="flex flex-col gap-sm">
              {g.length > 1 && <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">{tripName(g)} · {g.length} stops</h3>}
              {grid(g)}
            </div>
          ))}
        </section>
      );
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
  const typeCounts = new Map<string, number>();
  if (tabId) for (const i of nearby) for (const t of facets(i, tabId)) typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
  const types = [...typeCounts.entries()]
    .sort((a, b) => b[1] - a[1] || facetLabel(a[0]).localeCompare(facetLabel(b[0])))
    .map(([value, n]) => ({ value, label: facetLabel(value), n }));
  const activeType = topic && typeCounts.has(topic) ? topic : null;
  const inScope = activeType ? nearby.filter((i) => facets(i, tabId).includes(activeType)) : nearby;
  // If the chosen tag no longer exists in this list (e.g. after a source change), show everything.
  const activeTag = tag && inScope.some((i) => i.tags.includes(tag)) ? tag : null;
  const sorted = sortItems(activeTag ? inScope.filter((i) => i.tags.includes(activeTag)) : inScope, prefs.sort);
  // Done items stay on the To do list, below everything still to do.
  const items = [...sorted.filter((i) => i.status !== 'done'), ...sorted.filter((i) => i.status === 'done')];
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg tablet:px-lg desktop:px-xl">
      <header className="flex flex-wrap items-center gap-md">
        <button onClick={() => setView({ kind: 'tab', tab: 'places' })} className="leading-none" aria-label="Q home"><Logo size={36} /></button>
        <form className="order-last basis-full tablet:order-none tablet:basis-auto tablet:flex-1" role="search"
          onSubmit={(e) => { e.preventDefault(); if (query.trim()) setView({ kind: 'search', q: query.trim() }); }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search titles, places, tags, captions" aria-label="Search"
            className="h-10 w-full rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />
        </form>
        <button onClick={() => setView({ kind: 'add' })} aria-current={view.kind === 'add' ? 'page' : undefined}
          className="ml-auto h-8 rounded-sm bg-[var(--fg)] px-md text-sm font-medium text-[var(--ground)] tablet:ml-0">Add</button>
        <button onClick={() => setView({ kind: 'settings' })} className="text-sm text-[var(--fg-2)] underline underline-offset-4">Settings</button>
        <button onClick={() => supabase.auth.signOut()} className="text-sm text-[var(--fg-2)] underline underline-offset-4">Sign out</button>
      </header>

      <nav aria-label="Tabs" className="-mx-md overflow-x-auto px-md">
        <ul className="flex gap-lg whitespace-nowrap">
          {TABS.map((t) => {
            const active = view.kind === 'tab' && view.tab === t.id;
            return (
              <li key={t.id}>
                <button onClick={() => setView({ kind: 'tab', tab: t.id })} aria-current={active ? 'page' : undefined}
                  className={`pb-xs text-lg transition-colors duration-200 ${active ? 'border-b-2 border-[var(--label)] font-medium' : 'text-[var(--fg-2)] hover:text-[var(--fg)]'}`}>
                  {t.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {(view.kind === 'tab' || view.kind === 'search') && (
        <div className="flex flex-wrap items-center gap-sm">
          <QueueControls groups={groups} sources={sources} sort={prefs.sort}
            onSources={(next) => updatePrefs({ ...prefs, sources: next })} onSort={(sort) => updatePrefs({ ...prefs, sort })} />
          {view.kind === 'tab' && (
            <label className="flex h-8 items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">
              <span className="hidden text-[var(--fg-2)] tablet:inline">Status</span>
              <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as Item['status'])} className="bg-transparent font-medium outline-none">
                <option value="to_do">To do</option>
                <option value="done">Done</option>
                <option value="dismissed">Skipped</option>
              </select>
            </label>
          )}
          <DistanceFilter homes={homes} value={distance} onChange={updateDistance} onHere={setHere} />
        </div>
      )}
      {(view.kind === 'tab' || view.kind === 'search') && noPosition > 0 && (
        <p className="-mt-md text-sm text-[var(--fg-2)]">{noPosition} without a known location hidden while a distance is set.</p>
      )}

      {(view.kind === 'tab' || view.kind === 'search') && (
        <TagChips items={inScope} selected={activeTag} onSelect={setTag}
          types={types} selectedType={activeType} onType={setTopic} typeLabel={tabId === 'products' ? 'Filter by topic' : 'Filter by type'} />
      )}

      {error && <p role="alert" className="rounded-sm bg-[var(--panel)] p-md">{error}</p>}

      <main className="flex flex-col gap-xl">
        {view.kind === 'settings' && <><Groups /><Settings /><Services /><SendToQ /></>}
        {view.kind === 'add' && <Add fromShare={fromShare} />}
        {view.kind === 'search' && (
          <>
            <h2 className="text-[32px] font-light tracking-[-1px]">{items.length} {items.length === 1 ? 'result' : 'results'} for “{view.q}”</h2>
            {TABS.filter((t) => items.some((i) => i.tab === t.id)).map((t) => (
              <section key={t.id} className="flex flex-col gap-md">
                <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">{t.label}</h3>
                {grid(items.filter((i) => i.tab === t.id))}
              </section>
            ))}
          </>
        )}
        {view.kind === 'tab' && data && (
          items.length === 0
            ? <p className="text-lg text-[var(--fg-2)]">Nothing here yet.</p>
            : view.tab === 'travel' ? travel(items) : grid(items)
        )}
      </main>

      {open && <ItemDetail id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}
