import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { api, account, groups as groupsApi, type Home, type Me, type Item, type PileResponse } from './lib/api';
import { facetLabel, facets, inSources, SORTS, loadPrefs, savePrefs, sortItems, type Sort, type Sources } from './lib/queue';
import { FilterMenu } from './components/FilterMenu';
import { ShowingLine } from './components/ShowingLine';
import { Onboarding } from './components/Onboarding';
import { EventCalendar } from './components/EventCalendar';
import { locateMissing } from './lib/geocode';
import { AddButton, Avatar, HelpButton, GroupsButton, initials } from './components/TopBarIcons';
import { countOf, sentence, TABS, type TabId } from './lib/tabs';
import { SignIn } from './components/SignIn';
import { ItemCard } from './components/ItemCard';
import { ItemDetail } from './components/ItemDetail';
import { Profile } from './components/Profile';
import { Groups } from './components/Groups';
import { Add } from './components/Add';
import { Help } from './components/Help';
import { Logo, LogoSpinner } from './components/Logo';
import { PullToRefresh } from './components/PullToRefresh';
import { DistanceFilter } from './components/DistanceFilter';
import { distanceTo, loadDistance, saveDistance, type DistancePrefs, type Point } from './lib/distance';

type View = { kind: 'tab'; tab: TabId } | { kind: 'search'; q: string } | { kind: 'groups' } | { kind: 'profile' } | { kind: 'add' } | { kind: 'help' };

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

// What an empty list says: "No books to read in your Q yet." on To do, plainer on Done and Skipped.
function emptyText(tab: TabId, status: Item['status']): string {
  const many = TABS.find((t) => t.id === tab)?.many ?? 'things';
  if (status === 'done') return `No ${many} marked done yet.`;
  if (status === 'dismissed') return `No skipped ${many}.`;
  return `No ${many} in your Q yet. Tap + to add one.`;
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [view, setView] = useState<View>(fromShare ? { kind: 'add' } : { kind: 'tab', tab: 'places' });
  const [status, setStatus] = useState<Item['status']>('to_do');
  const [data, setData] = useState<PileResponse | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [homes, setHomes] = useState<Home[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [here, setHere] = useState<Point | null>(null);
  const [distance, setDistance] = useState(loadDistance);
  const updateDistance = (d: DistancePrefs) => { setDistance(d); saveDistance(d); };
  const [prefs, setPrefs] = useState(loadPrefs);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [pickedTypes, setPickedTypes] = useState<string[]>([]);
  // Events can be read as a list or as a calendar of what's coming up. Remembered on this device.
  const [eventView, setEventView] = useState<'list' | 'calendar'>(() => {
    try { return localStorage.getItem('q-event-view') === 'calendar' ? 'calendar' : 'list'; } catch { return 'list'; }
  });
  const pickEventView = (v: 'list' | 'calendar') => { setEventView(v); try { localStorage.setItem('q-event-view', v); } catch { /* private mode */ } };
  const updatePrefs = (p: { sources: Sources; sort: Sort }) => { setPrefs(p); savePrefs(p); };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // The item lists (a tab or a search) get the search bar, tabs and filters; the top-menu pages (Add, Help, Groups, Profile) don't.
  const listing = view.kind === 'tab' || view.kind === 'search';
  const load = useCallback(async () => {
    if (!session || !listing) return;
    setError('');
    try {
      setData(view.kind === 'tab' ? await api.pile(view.tab, status) : await api.search(view.q));
    } catch (e) {
      setError((e as Error).message);
      setData(null);
    }
  }, [session, view, status, listing]);
  useEffect(() => { load(); }, [load]);
  // Places and events without a position get one from this browser, a few at a time, so the distance filter can use them.
  useEffect(() => {
    if (!data) return;
    let live = true;
    locateMissing(data.items).then((n) => { if (n && live) load(); });
    return () => { live = false; };
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (session) groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, [session, view.kind]);

  const loadMe = useCallback(() => {
    if (session) account.me().then((m) => { setMe(m); setHomes(m.homes); }).catch(() => setHomes([]));
  }, [session]);
  useEffect(() => { loadMe(); }, [loadMe, view.kind]);

  // A type filter belongs to one list; clear it when you move to another tab or search.
  const viewKey = view.kind === 'tab' ? view.tab : view.kind === 'search' ? `q:${view.q}` : view.kind;
  useEffect(() => { setPickedTypes([]); }, [viewKey]);

  const page = view.kind === 'tab' ? view.tab : 'default';
  useEffect(() => { document.body.dataset.page = page; }, [page]);

  if (session === undefined) return <main className="flex min-h-screen items-center justify-center"><LogoSpinner size={64} /></main>;
  if (!session) return <SignIn />;
  // First run. (An older API that doesn't send onboarded_at never triggers it.)
  if (me && me.member.onboarded_at === null) {
    return <Onboarding initial={{ first: me.member.first_name ?? '', last: me.member.last_name ?? '' }} onDone={loadMe} />;
  }
  const email = session.user.email ?? '';
  const fullName = [me?.member.first_name, me?.member.last_name].filter(Boolean).join(' ') || me?.member.display_name || email;

  const card = (i: Item) => <ItemCard key={i.id} item={i} onOpen={() => setOpen(i.id)} />;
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
  // Ticked values that no longer exist in this list (e.g. after a source change) are ignored.
  const activeTypes = pickedTypes.filter((t) => typeCounts.has(t));
  const inScope = activeTypes.length ? nearby.filter((i) => facets(i, tabId).some((f) => activeTypes.includes(f))) : nearby;
  const sorted = sortItems(inScope, prefs.sort);
  // Done items stay on the To do list, below everything still to do.
  const items = [...sorted.filter((i) => i.status !== 'done'), ...sorted.filter((i) => i.status === 'done')];
  // Pull down on a phone to fetch the list again, so catches filed since the page opened show up.
  const refresh = () => Promise.all([load(), groupsApi.list().then((r) => setGroups(r.groups)).catch(() => {})]);
  return (
    <PullToRefresh onRefresh={refresh} enabled={listing && !open}>
    <div className="mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg tablet:px-lg desktop:px-xl">
      <header className="flex flex-wrap items-center gap-md">
        <button onClick={() => setView({ kind: 'tab', tab: 'places' })} className="leading-none" aria-label="Q home"><Logo size={36} /></button>
        {listing ? (
          <form className="order-last basis-full tablet:order-none tablet:basis-auto tablet:flex-1" role="search"
            onSubmit={(e) => { e.preventDefault(); if (query.trim()) setView({ kind: 'search', q: query.trim() }); }}>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search titles, places, tags, captions" aria-label="Search"
              className="h-10 w-full rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />
          </form>
        ) : <div className="hidden tablet:block tablet:flex-1" />}
        <div className="ml-auto flex items-center gap-xs tablet:ml-0">
          <AddButton onClick={() => setView({ kind: 'add' })} current={view.kind === 'add'} />
          <HelpButton onClick={() => setView({ kind: 'help' })} current={view.kind === 'help'} />
          <GroupsButton onClick={() => setView({ kind: 'groups' })} current={view.kind === 'groups'} />
          <span className="ml-xs"><Avatar text={initials(me?.member.first_name, me?.member.last_name, me?.member.display_name || email)}
            name={fullName} email={email} onProfile={() => setView({ kind: 'profile' })} onSignOut={() => supabase.auth.signOut()} /></span>
        </div>
      </header>

      {listing && <nav aria-label="Tabs" className="-mx-md overflow-x-auto px-md">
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
      </nav>}

      {listing && (
        // Same gap above the Showing line as below it (gap-xl here and in the page column).
        <div className="flex flex-col gap-xl">
          <div className="flex flex-wrap items-center gap-sm">
            <FilterMenu types={types} heading={tabId === 'products' ? 'Topic' : 'Type'} picked={activeTypes} onChange={setPickedTypes} />
            <DistanceFilter homes={homes} value={distance} onChange={updateDistance} onHere={setHere} />
            <label className="ml-auto flex h-8 items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">
              <span className="hidden text-[var(--fg-2)] tablet:inline">Sort</span>
              <select aria-label="Sort" value={prefs.sort} onChange={(e) => updatePrefs({ ...prefs, sort: e.target.value as Sort })} className="bg-transparent font-medium outline-none">
                {SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-col gap-sm">
            <div className="flex items-center justify-between gap-sm">
              <ShowingLine groups={groups} sources={sources} onSources={(next) => updatePrefs({ ...prefs, sources: next })}
                status={view.kind === 'tab' ? status : null} onStatus={setStatus} count={items.length} tab={view.kind === 'tab' ? tabId : null} />
              {view.kind === 'tab' && view.tab === 'events' && (
                <div role="group" aria-label="Show events as" className="flex shrink-0 rounded-sm ring-1 ring-[var(--fg-2)]">
                  {(['list', 'calendar'] as const).map((v) => (
                    <button key={v} onClick={() => pickEventView(v)} aria-pressed={eventView === v} aria-label={v === 'list' ? 'List' : 'Calendar'} title={v === 'list' ? 'List' : 'Calendar'}
                      className={`flex h-8 w-8 items-center justify-center rounded-sm ${eventView === v ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {v === 'list'
                          ? <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="0.6" fill="currentColor" /><circle cx="4.5" cy="12" r="0.6" fill="currentColor" /><circle cx="4.5" cy="18" r="0.6" fill="currentColor" /></>
                          : <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>}
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {noPosition > 0 && <p className="text-sm text-[var(--fg-2)]">{noPosition} without a known location hidden while a distance is set.</p>}
          </div>
        </div>
      )}

      {error && <p role="alert" className="rounded-sm bg-[var(--panel)] p-md">{error}</p>}

      <main className="flex flex-col gap-xl">
        {view.kind === 'groups' && <Groups />}
        {view.kind === 'profile' && <Profile name={{ first: me?.member.first_name ?? '', last: me?.member.last_name ?? '' }} email={email}
          onSaved={loadMe} onSignOut={() => supabase.auth.signOut()} />}
        {view.kind === 'add' && <Add fromShare={fromShare} />}
        {view.kind === 'help' && <Help />}
        {view.kind === 'search' && (
          <>
            <h2 className="text-[32px] font-light tracking-[-1px]">{countOf(items.length)} matching “{view.q}”</h2>
            {TABS.filter((t) => items.some((i) => i.tab === t.id)).map((t) => (
              <section key={t.id} className="flex flex-col gap-md">
                <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">{sentence(t.many)}</h3>
                {grid(items.filter((i) => i.tab === t.id))}
              </section>
            ))}
          </>
        )}
        {view.kind === 'tab' && data && (
          items.length === 0
            ? <p className="text-lg text-[var(--fg-2)]">{emptyText(view.tab, status)}</p>
            : view.tab === 'travel' ? travel(items)
            : view.tab === 'events' && eventView === 'calendar' ? <EventCalendar items={items} onOpen={setOpen} />
            : grid(items)
        )}
      </main>

      {open && <ItemDetail id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
    </PullToRefresh>
  );
}
