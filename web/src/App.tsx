import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { api, groups as groupsApi, type Item, type PileResponse } from './lib/api';
import { inSources, loadPrefs, savePrefs, sortItems, topicLabel, type Sort, type Sources } from './lib/queue';
import { QueueControls } from './components/QueueControls';
import { TABS, type TabId } from './lib/tabs';
import { SignIn } from './components/SignIn';
import { ItemCard } from './components/ItemCard';
import { ItemDetail } from './components/ItemDetail';
import { Settings } from './components/Settings';
import { Groups } from './components/Groups';
import { Add } from './components/Add';
import { SendToQ } from './components/SendToQ';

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

  const page = view.kind === 'tab' ? view.tab : 'default';
  useEffect(() => { document.body.dataset.page = page; }, [page]);

  if (session === undefined) return null;
  if (!session) return <SignIn />;

  async function setItemStatus(id: string, s: Item['status']) {
    await api.setStatus(id, s).catch((e) => setError(e.message));
    load();
  }
  const card = (i: Item) => <ItemCard key={i.id} item={i} onOpen={() => setOpen(i.id)} onStatus={(s) => setItemStatus(i.id, s)} />;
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
  const queued = sortItems((data?.items ?? []).filter((i) => inSources(i, sources)), prefs.sort);
  // Products can be narrowed by topic (home, garden, tech…), counted from what's in view.
  const showTopics = view.kind === 'tab' && view.tab === 'products';
  const topicCounts = new Map<string, number>();
  if (showTopics) for (const i of queued) for (const t of i.topics ?? []) topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  const activeTopic = showTopics && topic && topicCounts.has(topic) ? topic : null;
  const filtered = activeTopic ? queued.filter((i) => i.topics?.includes(activeTopic)) : queued;
  // Done items stay on the To do list, below everything still to do.
  const items = [...filtered.filter((i) => i.status !== 'done'), ...filtered.filter((i) => i.status === 'done')];
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg tablet:px-lg desktop:px-xl">
      <header className="flex flex-wrap items-center gap-md">
        <button onClick={() => setView({ kind: 'tab', tab: 'places' })} className="text-[48px] leading-none font-black tracking-[-2px]" aria-label="Q home">Q</button>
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
        <div className="flex flex-wrap items-center justify-between gap-sm">
        {view.kind === 'tab' ? (
        <div className="flex gap-sm" role="group" aria-label="Status">
          {(['to_do', 'done', 'dismissed'] as const).map((s) => (
            <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}
              className={`h-8 rounded-sm px-md text-sm ${status === s ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
              {s === 'to_do' ? 'To do' : s === 'done' ? 'Done' : 'Skipped'}
            </button>
          ))}
        </div>
        ) : <span />}
          <QueueControls groups={groups} sources={sources} sort={prefs.sort}
            onSources={(next) => updatePrefs({ ...prefs, sources: next })} onSort={(sort) => updatePrefs({ ...prefs, sort })} />
        </div>
      )}

      {showTopics && topicCounts.size > 0 && (
        <div className="-mx-md overflow-x-auto px-md">
          <div className="flex gap-sm whitespace-nowrap" role="group" aria-label="Product topics">
            {[[null, queued.length] as const, ...[...topicCounts.entries()].sort((a, b) => topicLabel(a[0]).localeCompare(topicLabel(b[0])))].map(([t, n]) => (
              <button key={t ?? 'all'} onClick={() => setTopic(t)} aria-pressed={activeTopic === t}
                className={`h-8 shrink-0 rounded-sm px-md text-sm ${activeTopic === t ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
                {t ? topicLabel(t) : 'All'} <span className="opacity-70">{n}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p role="alert" className="rounded-sm bg-[var(--panel)] p-md">{error}</p>}

      <main className="flex flex-col gap-xl">
        {view.kind === 'settings' && <><Groups /><Settings /><SendToQ /></>}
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
