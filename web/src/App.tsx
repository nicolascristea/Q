import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { api, account, guessCategory, inputs, setInviteKey, groups as groupsApi, type Home, type Me, type Item, type PileResponse } from './lib/api';
import { facetLabel, facets, TOPIC_TABS, UNTYPED, inSources, SORTS, loadPrefs, savePrefs, sortItems, type Sort, type Sources } from './lib/queue';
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
import { countOf, orderTabs, sentence, TABS, type TabId } from './lib/tabs';
import { createPortal } from 'react-dom';
import { TabOrder, pencil } from './components/TabOrder';
import { NoAccess, SignIn } from './components/SignIn';
import { Invites } from './components/Invites';
import { ItemCard } from './components/ItemCard';
import { ItemDetail } from './components/ItemDetail';
import { Incoming, IncomingButton, usePending } from './components/Pending';
import { Banner } from './components/edge/Banner';
import { ago, flush, keepPile, keptPile, outbox, type Waiting } from './lib/offline';
import { Profile } from './components/Profile';
import { Groups } from './components/Groups';
import { Help } from './components/Help';
import { Logo, LogoSpinner, QMark } from './components/Logo';
import { PullToRefresh } from './components/PullToRefresh';
import { bigSolid, CardSkeletons, Message, Skeleton, ghost, solid, useToast } from './components/ui';
import { DistanceFilter } from './components/DistanceFilter';
import { distanceTo, loadDistance, saveDistance, type DistancePrefs, type Point } from './lib/distance';
import { countryOf } from './lib/country';
import { when } from './lib/when';

// Travel's country filter files things with no country it can read under this.
const ELSEWHERE = '_elsewhere';
import { current, HOME, push, readHash, replace, samePage, type Loc, type Page } from './lib/nav';

// Distance only means something for things you go to.
const NEAR_TABS: TabId[] = ['places', 'events'];

const fromShare = new URLSearchParams(window.location.search).has('share');
const start = readHash();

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

// What an empty list says: "No books to read yet".
function emptyText(tab: TabId): string {
  const many = TABS.find((t) => t.id === tab)?.many ?? 'things';
  return `No ${many} yet`;
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [view, setView] = useState<Page>(start.page);
  const [toastNode, toast] = useToast();
  // Set when the session died in the background: the email it belonged to, for "Sign in again".
  const [again, setAgain] = useState<string | null>(null);
  // Signed in, but this email has no Q yet: no shared-Q invite and no good key.
  const [noAccess, setNoAccess] = useState(false);
  // When the list on screen is a kept copy from before the signal went.
  const [keptAt, setKeptAt] = useState<number | null>(null);
  const [data, setData] = useState<PileResponse | null>(null);
  // Which list the data belongs to, so switching tabs shows a skeleton instead of the last tab's things.
  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState(start.search ?? '');
  const [searching, setSearching] = useState(!!start.search);
  // Where the + sits on screen, so the Add sheet can grow out of it. Something shared from another app opens it straight away.
  const [adding, setAdding] = useState<{ x: number; y: number } | null>(fromShare ? { x: window.innerWidth / 2, y: window.innerHeight - 58 } : null);
  const [open, setOpen] = useState<string | null>(start.open);
  // Search results are laid over the page, so closing them shows exactly what was there before.
  const [searchQ, setSearchQ] = useState<string | null>(start.search);
  const [found, setFound] = useState<PileResponse | null>(null);
  const [foundKey, setFoundKey] = useState('');
  const [searchError, setSearchError] = useState('');
  // Bumped when the detail sheet changes something, so Account › Activity can reload.
  const [version, setVersion] = useState(0);
  const [homes, setHomes] = useState<Home[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  // Your own tab order: saved on your account, with a copy in this browser so it shows before /me answers.
  const [tabOrder, setTabOrder] = useState<string[] | null>(() => { try { return JSON.parse(localStorage.getItem('q-tab-order') ?? 'null'); } catch { return null; } });
  const [ordering, setOrdering] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const tabs = orderTabs(tabOrder);
  const saveTabOrder = (order: string[]) => {
    setTabOrder(order); setOrdering(false);
    try { localStorage.setItem('q-tab-order', JSON.stringify(order)); } catch { /* private mode */ }
    account.setTabOrder(order).catch(() => { /* kept in this browser; the account copy catches up next save */ });
  };
  const [here, setHere] = useState<Point | null>(null);
  const [distance, setDistance] = useState(loadDistance);
  const updateDistance = (d: DistancePrefs) => { setDistance(d); saveDistance(d); };
  const [prefs, setPrefs] = useState(loadPrefs);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [pickedTypes, setPickedTypes] = useState<string[]>([]);
  const [pickedCountries, setPickedCountries] = useState<string[]>([]);
  // Events can be read as a list or as a calendar of what's coming up. Remembered on this device.
  const [eventView, setEventView] = useState<'list' | 'calendar'>(() => {
    try { return localStorage.getItem('q-event-view') === 'calendar' ? 'calendar' : 'list'; } catch { return 'list'; }
  });
  const pickEventView = (v: 'list' | 'calendar') => { setEventView(v); try { localStorage.setItem('q-event-view', v); } catch { /* private mode */ } };
  const updatePrefs = (p: { sources: Sources; sort: Sort }) => { setPrefs(p); savePrefs(p); };
  // Travel opens on Recommended (road trips, then far away by country). Picking any other sort lays it out flat in that order.
  const [travelSort, setTravelSort] = useState<'recommended' | Sort>(() => {
    try { const v = localStorage.getItem('q-travel-sort'); return v && SORTS.some((o) => o.id === v) ? v as Sort : 'recommended'; } catch { return 'recommended'; }
  });
  const pickTravelSort = (v: 'recommended' | Sort) => { setTravelSort(v); try { localStorage.setItem('q-travel-sort', v); } catch { /* private mode */ } };

  // Every screen, detail, search and the Add sheet is a step in the browser history, so Back stays inside Q.
  const loc: Loc = { page: view, open, search: searchQ, adding: !!adding };
  const locRef = useRef(loc);
  locRef.current = loc;
  const restoreScroll = useRef<number | null>(null);
  const show = (l: Loc) => {
    setView(l.page); setOpen(l.open); setSearchQ(l.search);
    setSearching(!!l.search); setQuery(l.search ?? '');
    if (!l.adding) setAdding(null);
  };
  useEffect(() => {
    // Mark where we start (and drop the ?share the iPhone shortcut opened with, keeping the screen).
    const first = current() ?? { ...locRef.current, depth: 0 };
    window.history.replaceState({ ...first, adding: false }, '', `${window.location.pathname}${window.location.hash || '#/places'}`);
    const onPop = (e: PopStateEvent) => {
      const s: Loc & { scrollY?: number } = (e.state as (Loc & { scrollY?: number }) | null) ?? readHash();
      restoreScroll.current = s.scrollY ?? null;
      show(s);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // Coming back to a list lands where you left it.
  useLayoutEffect(() => {
    if (restoreScroll.current == null) return;
    window.scrollTo(0, restoreScroll.current);
    restoreScroll.current = null;
  });
  const go = (next: Partial<Loc>, how: 'push' | 'replace' = 'push') => {
    const l = { ...locRef.current, ...next };
    (how === 'push' ? push : replace)(l);
    show(l);
    if (how === 'push' && !next.open && !next.search && !next.adding) window.scrollTo(0, 0);
  };
  // Leave a step: if it's in the history, go back to it (so the address and Back stay in line); otherwise just close it.
  const leave = (key: 'open' | 'search' | 'adding', fallback: Partial<Loc>) => {
    const s = current();
    if (s?.[key] && s.depth > 0) window.history.back();
    else { const l = { ...locRef.current, ...fallback }; replace(l); show(l); }
  };
  // Tabs replace each other, so Back from a tab doesn't walk through every tab you looked at.
  const goTab = (tab: TabId) => {
    const page: Page = { kind: 'tab', tab };
    if (samePage(page, view) && !searchQ && !open) return;
    go({ page, open: null, search: null, adding: false }, view.kind === 'tab' ? 'replace' : 'push');
  };
  const goPage = (page: Page) => { if (!samePage(page, view)) go({ page, open: null, search: null, adding: false }); };
  // × on Help, Shared Qs and Account: back to wherever you were, or home if you landed here directly.
  const closePage = () => {
    if ((current()?.depth ?? 0) > 0) window.history.back();
    else go({ page: HOME, open: null, search: null, adding: false }, 'replace');
  };
  const openItem = (id: string) => go({ open: id });
  const closeItem = () => leave('open', { open: null });
  const runSearch = (q: string) => go({ search: q, open: null }, searchQ ? 'replace' : 'push');
  const closeSearch = () => { setSearching(false); setQuery(''); if (searchQ) leave('search', { search: null }); };
  const openAdd = (at: { x: number; y: number }) => { setSearching(false); setAdding(at); push({ ...locRef.current, adding: true }); };
  const closeAdd = () => leave('adding', { adding: false });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    // The Q API said the session is no good: sign out here only, keep the address and the view (it's in the URL).
    const signedOut = () => supabase.auth.getSession().then(({ data: d }) => {
      setAgain(d.session?.user.email ?? '');
      supabase.auth.signOut({ scope: 'local' });
    });
    window.addEventListener('q:signed-out', signedOut);
    const refused = () => setNoAccess(true);
    window.addEventListener('q:no-access', refused);
    return () => { data.subscription.unsubscribe(); window.removeEventListener('q:signed-out', signedOut); window.removeEventListener('q:no-access', refused); };
  }, []);

  // The tabs get the category row, filters and the Add/Search bar; Help, Shared Qs and Account have a × instead.
  const tabId = view.kind === 'tab' ? view.tab : null;
  const [picking, setPicking] = useState<Set<string> | null>(null);
  useEffect(() => { setPicking(null); }, [tabId]);
  const listing = tabId !== null;
  const load = useCallback(async () => {
    if (!session || !tabId) return;
    setError('');
    try {
      const d = await api.pile(tabId);
      setData(d); setLoadedKey(tabId); setKeptAt(null);
      keepPile(tabId, d);
    } catch (e) {
      // No signal: show the last list this tab loaded, and say how old it is.
      const kept = navigator.onLine ? null : keptPile(tabId);
      if (kept) { setData(kept.data); setLoadedKey(tabId); setKeptAt(kept.at); return; }
      setError(navigator.onLine ? (e as Error).message : 'offline');
      setData(null);
    }
  }, [session, tabId]);
  useEffect(() => { load(); }, [load]);
  // Back online: send links that waited on this phone, then reload.
  const [waiting, setWaiting] = useState(outbox().length);
  useEffect(() => {
    if (!session) return;
    const send = (w: Waiting) => { const f = new FormData(); f.set('text', w.link); if (w.note) f.set('note', w.note); return inputs.add(f); };
    const online = () => flush(send).then((n) => { if (n) toast(`Sent ${n === 1 ? 'the link' : `${n} links`} you added offline`); load(); pending.refresh(); });
    const count = () => setWaiting(outbox().length);
    online();
    window.addEventListener('online', online);
    window.addEventListener('q:outbox', count);
    return () => { window.removeEventListener('online', online); window.removeEventListener('q:outbox', count); };
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps
  // Just-added things wait at the front of the list until Q has read them; when one lands, the list reloads.
  const pending = usePending(!!session, load, view.kind === 'incoming', toast);
  useEffect(() => { if (!adding) pending.refresh(); }, [adding]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadFound = useCallback(async () => {
    if (!session || !searchQ) return;
    setSearchError('');
    try { setFound(await api.search(searchQ)); setFoundKey(searchQ); }
    catch (e) { setSearchError(navigator.onLine ? (e as Error).message : 'offline'); setFound(null); }
  }, [session, searchQ]);
  useEffect(() => { loadFound(); }, [loadFound]);
  // Places and events without a position get one from this browser, a few at a time, so the distance filter can use them.
  useEffect(() => {
    if (!data) return;
    let live = true;
    locateMissing(data.items).then((n) => { if (n && live) load(); });
    return () => { live = false; };
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (session) groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, [session, view.kind]);

  const loadMe = useCallback(() => {
    // The first call that works means the invite key (if any) has done its job.
    if (session) account.me().then((m) => { setMe(m); setInviteKey(null); setNoAccess(false); setHomes(m.homes); if (m.member?.tab_order?.length) setTabOrder(m.member.tab_order); }).catch(() => setHomes([]));
  }, [session]);
  useEffect(() => { loadMe(); }, [loadMe, view.kind]);

  // A type filter belongs to one list; clear it when you move to another tab or search.
  const viewKey = tabId ?? view.kind;
  const loading = listing && !error && loadedKey !== viewKey;
  const searchLoading = !!searchQ && !searchError && foundKey !== searchQ;
  useEffect(() => { setPickedTypes([]); setPickedCountries([]); }, [viewKey]);

  // Sign-in, the welcome and the top-nav pages (Help, Shared Qs, Account) are slate; each tab has its own colour.
  const page = !session || noAccess || me?.member.onboarded_at === null || !tabId ? 'account' : searchQ ? 'default' : tabId;
  useEffect(() => { document.body.dataset.page = page; }, [page]);

  if (session === undefined) return <main className="flex min-h-screen items-center justify-center"><LogoSpinner size={64} /></main>;
  if (!session) return <SignIn again={again} />;
  if (noAccess) return <NoAccess email={session.user.email ?? ''} onKey={() => { setNoAccess(false); loadMe(); load(); }} />;
  // First run. (An older API that doesn't send onboarded_at never triggers it.)
  if (me && me.member.onboarded_at === null) {
    return <Onboarding initial={{ first: me.member.first_name ?? '', last: me.member.last_name ?? '' }} onDone={loadMe} />;
  }
  const email = session.user.email ?? '';
  const fullName = [me?.member.first_name, me?.member.last_name].filter(Boolean).join(' ') || me?.member.display_name || email;

  // Selecting on Art & Design (library owners): tap cards with an image to pick them, then move them all at once.
  const pickable = (i: Item) => !!i.image_url && !i.in_library;
  const card = (i: Item) => picking
    ? <ItemCard key={i.id} item={i} picked={pickable(i) ? picking.has(i.id) : undefined}
        onOpen={() => pickable(i) && setPicking((p) => { const n = new Set(p); if (n.has(i.id)) n.delete(i.id); else n.add(i.id); return n; })} />
    : <ItemCard key={i.id} item={i} onOpen={() => openItem(i.id)} />;
  async function movePicked() {
    if (!picking || !data) return;
    const chosen = data.items.filter((i) => picking.has(i.id));
    const moved: string[] = [];
    for (const i of chosen) await api.moveToLibrary(i.id, guessCategory(i)).then(() => moved.push(i.id)).catch(() => {});
    setPicking(null); load();
    const failed = chosen.length - moved.length;
    toast(`Moved ${moved.length} to Design Library${failed ? `. ${failed} couldn't move` : ''}`, { label: 'Undo', run: async () => {
      for (const id of moved) await api.undoLibrary(id).catch(() => {});
      load();
    } });
  }
  const grid = (items: Item[]) => (
    <div className="grid grid-cols-1 gap-md min-[400px]:grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4">
      {items.map(card)}
    </div>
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
      // Far away reads by country: "Japan · 4 stops", every time, with trips to the same country kept side by side.
      if (s.title === 'Far away') {
        const byCountry = new Map<string, Item[]>();
        for (const g of groups) for (const i of g) {
          const c = countryOf(i) ?? 'Elsewhere';
          byCountry.set(c, [...(byCountry.get(c) ?? []), i]);
        }
        const countries = [...byCountry.entries()]
          .sort((a, b) => (a[0] === 'Elsewhere' ? 1 : 0) - (b[0] === 'Elsewhere' ? 1 : 0) || b[1].length - a[1].length || a[0].localeCompare(b[0]));
        return (
          <section key={s.title} className="flex flex-col gap-lg">
            <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">{s.title}</h2>
            {countries.map(([country, list]) => (
              <div key={country} className="flex flex-col gap-sm">
                <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">{country} · {list.length} {list.length === 1 ? 'stop' : 'stops'}</h3>
                {grid(list)}
              </div>
            ))}
          </section>
        );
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

  // Style reads in three sections, Fashion, Beauty and Interiors, each kept in the chosen sort. Empty ones are left out.
  function style(items: Item[]) {
    const order = ['fashion', 'beauty', 'interiors'];
    const sections = [...order.map((t) => ({ title: facetLabel(t), items: items.filter((i) => i.subtype === t) })),
      { title: 'Other', items: items.filter((i) => !order.includes(i.subtype ?? '')) }].filter((s) => s.items.length > 0);
    if (sections.length < 2) return grid(items);
    return sections.map((s) => (
      <section key={s.title} className="flex flex-col gap-lg">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">{s.title}</h2>
        {grid(s.items)}
      </section>
    ));
  }

  // Drop selections for groups you're no longer in, then filter and sort on this device.
  const sources = prefs.sources.filter((s) => s === 'mine' || groups.some((g) => g.id === s));
  const inSource = (data?.items ?? []).filter((i) => inSources(i, sources));
  // Distance applies only on Places and Events, once a radius is chosen; items with no known position are left out then.
  const near = tabId !== null && NEAR_TABS.includes(tabId);
  const radius = near ? distance.radius : null;
  const originOk = distance.origin !== 'here' || here !== null;
  const nearby = radius != null && originOk
    ? inSource.filter((i) => { const d = distanceTo(i, distance.origin, homes, here); return d != null && d <= radius; })
    : inSource;
  // Each tab can be narrowed by type (restaurant, festival, thriller…); Products by topic. Counted from what's in view.
  const typeCounts = new Map<string, number>();
  if (tabId) for (const i of nearby) for (const t of facets(i, tabId)) typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
  // Other always goes last, whatever its count.
  const types = [...typeCounts.entries()]
    .sort((a, b) => Number(a[0] === UNTYPED) - Number(b[0] === UNTYPED) || b[1] - a[1] || facetLabel(a[0]).localeCompare(facetLabel(b[0])))
    .map(([value, n]) => ({ value, label: facetLabel(value), n }));
  // Ticked values that no longer exist in this list (e.g. after a source change) are ignored.
  const activeTypes = pickedTypes.filter((t) => typeCounts.has(t));
  const typed = activeTypes.length ? nearby.filter((i) => facets(i, tabId).some((f) => activeTypes.includes(f))) : nearby;
  // Travel can also be narrowed by country: only countries something in the list is in, most first, Elsewhere last.
  const onTravel = tabId === 'travel';
  const countryCounts = new Map<string, number>();
  if (onTravel) for (const i of typed) { const c = countryOf(i) ?? ELSEWHERE; countryCounts.set(c, (countryCounts.get(c) ?? 0) + 1); }
  const countries = [...countryCounts.entries()]
    .sort((a, b) => Number(a[0] === ELSEWHERE) - Number(b[0] === ELSEWHERE) || b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value, n]) => ({ value, label: value === ELSEWHERE ? 'Elsewhere' : value, n }));
  const activeCountries = pickedCountries.filter((c) => countryCounts.has(c));
  const inScope = onTravel && pickedCountries.includes('-') ? []
    : onTravel && activeCountries.length ? typed.filter((i) => activeCountries.includes(countryOf(i) ?? ELSEWHERE)) : typed;
  const sortOptions: { id: 'recommended' | Sort; label: string }[] = onTravel ? [{ id: 'recommended', label: 'Recommended' }, ...SORTS] : SORTS;
  const sortNow = onTravel ? travelSort : prefs.sort;
  const pickSort = (v: 'recommended' | Sort) => { if (onTravel) pickTravelSort(v); else updatePrefs({ ...prefs, sort: v as Sort }); };
  const sort = onTravel ? (travelSort === 'recommended' ? 'date' : travelSort) : prefs.sort;
  const sorted = sortItems(inScope, sort);
  // Done and skipped things leave your own lists (they live in Account › Activity); search still finds them.
  const toDo = sorted.filter((i) => i.status === 'to_do');
  // Events that have already happened are hidden unless you ask for them (the toggle under the list/calendar switch).
  const pastCount = tabId === 'events' ? toDo.filter((i) => when(i) === 'past').length : 0;
  const items = tabId === 'events' && !showPast ? toDo.filter((i) => when(i) !== 'past') : toDo;
  // Search results: your Qs and sort apply, the tab's type and distance filters don't.
  const results = sortItems((found?.items ?? []).filter((i) => inSources(i, sources)), prefs.sort);
  // Pull down on a phone to fetch the list again, so catches filed since the page opened show up.
  // Clear every filter on this list: all types, any distance, every Q.
  const showEverything = () => { setPickedTypes([]); setPickedCountries([]); setShowPast(true); if (near) updateDistance({ ...distance, radius: null }); updatePrefs({ ...prefs, sources: [] }); };
  const refresh = () => Promise.all([load(), groupsApi.list().then((r) => setGroups(r.groups)).catch(() => {})]);
  return (
    <>
    <PullToRefresh onRefresh={refresh} enabled={listing && !open && !searchQ}>
    <div className={`mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg tablet:px-lg desktop:px-xl ${listing ? 'pb-[140px]' : ''}`}>
      {/* On lists, the top bar and the category tabs stay put while the cards scroll under them. */}
      <div className={listing ? 'sticky top-0 z-20 -mx-md -mt-lg flex flex-col gap-lg bg-[var(--ground)] px-md pt-lg pb-sm tablet:-mx-lg tablet:px-lg desktop:-mx-xl desktop:px-xl' : 'contents'}>
      {!listing ? (
        // Help, Shared Qs and Account take the whole screen; the × stays in reach as you scroll and goes back to where you were.
        <header className="sticky top-0 z-20 -mx-md -mt-lg flex items-center justify-end bg-[var(--ground)] px-md pt-lg pb-sm tablet:-mx-lg tablet:px-lg desktop:-mx-xl desktop:px-xl">
          <button onClick={closePage} aria-label={`Close ${view.kind === 'help' ? 'help' : view.kind === 'groups' ? 'shared Qs' : view.kind === 'invites' ? 'invites' : view.kind === 'incoming' ? 'incoming' : 'account'}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--panel)]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </header>
      ) : (
        // Help on the left, the Q in the middle (home), Shared Qs and you on the right.
        <header className="grid grid-cols-[1fr_auto_1fr] items-center">
          <span className="flex items-center gap-xs justify-self-start">
            <HelpButton onClick={() => goPage({ kind: 'help' })} current={false} />
            <IncomingButton reading={pending.counts.reading} onClick={() => goPage({ kind: 'incoming' })} />
          </span>
          <button onClick={() => goTab(tabs[0].id)} className="leading-none" aria-label="Q home"><Logo size={36} /></button>
          <span className="flex items-center gap-xs justify-self-end">
            <GroupsButton onClick={() => goPage({ kind: 'groups' })} current={false} />
            <span className="ml-xs"><Avatar text={initials(me?.member.first_name, me?.member.last_name, me?.member.display_name || email)}
              name={fullName} onProfile={() => goPage({ kind: 'profile' })} /></span>
          </span>
        </header>
      )}

      {listing && <nav aria-label="Tabs" className="-mx-md overflow-x-auto px-md">
        <ul className="flex items-start gap-lg whitespace-nowrap">
          {tabs.map((t) => {
            const active = tabId === t.id;
            return (
              <li key={t.id}>
                <button onClick={() => goTab(t.id)} aria-current={active ? 'page' : undefined}
                  className={`pb-xs text-lg transition-colors duration-200 ${active ? 'border-b-2 border-[var(--label)] font-medium' : 'text-[var(--fg-2)] hover:text-[var(--fg)]'}`}>
                  {t.label}
                </button>
              </li>
            );
          })}
          <li>
            <button onClick={() => setOrdering(true)} aria-label="Change the order of the tabs" title="Order tabs"
              className="flex h-7 w-7 items-center justify-center text-[var(--fg-2)] transition-colors duration-200 hover:text-[var(--fg)]">{pencil}</button>
          </li>
        </ul>
      </nav>}
      {/* On body, so the header's stacking context can't put the + and search pill above it. */}
      {ordering && createPortal(<TabOrder order={tabs.map((t) => t.id)} onSave={saveTabOrder} onClose={() => setOrdering(false)} />, document.body)}
      </div>

      {listing && (
        // The filters and the Showing line read as one unit: half the old gaps between them, and down to the list.
        <div className="flex flex-col gap-lg">
          {/* Every tab has the type filter, even before it has anything in it. */}
          <div className="flex flex-wrap items-center gap-sm pt-md">
            <div className="seg">
              <FilterMenu types={types} heading={tabId && TOPIC_TABS.includes(tabId) ? 'Topic' : 'Type'} picked={pickedTypes.includes('-') ? ['-'] : activeTypes} onChange={setPickedTypes} />
              {onTravel && <FilterMenu types={countries} heading="Country" plural="countries" picked={pickedCountries.includes('-') ? ['-'] : activeCountries} onChange={setPickedCountries} />}
              {near && <DistanceFilter homes={homes} value={distance} onChange={updateDistance} onHere={setHere} />}
            </div>
          </div>
          {/* Events: list or calendar, between the filters and the Showing line, which move apart to make room. */}
          {tabId === 'events' && (
            <div className="flex justify-center">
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
            </div>
          )}
          <div className="flex flex-col gap-sm">
            {(keptAt || waiting > 0) && (
              <Banner icon="offline">
                {keptAt ? <>You're offline. This is your <QMark /> from <b className="font-medium">{ago(keptAt)}</b>. </> : null}
                {waiting > 0 ? `${waiting === 1 ? 'A link you added waits' : `${waiting} links you added wait`} on this phone until you're back online.` : keptAt ? 'Anything you add waits on this phone.' : ''}
              </Banner>
            )}
            <div className={`menu-row ${loading || error ? 'invisible' : ''}`}>
              <ShowingLine groups={groups} sources={sources} onSources={(next) => updatePrefs({ ...prefs, sources: next })}
                count={items.length} tab={tabId} />
            {tabId === 'design' && me?.admin && (
              <button onClick={() => setPicking((p) => (p ? null : new Set()))} className="h-8 shrink-0 text-sm font-medium underline underline-offset-4">
                {picking ? 'Cancel' : 'Select'}
              </button>
            )}
            {/* The calendar is always in date order, so it has no sort. */}
            {!(tabId === 'events' && eventView === 'calendar') && <Popover label="Sort" align="right" trigger={(open, toggle) => (
              <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className="flex h-8 shrink-0 items-center gap-xs text-sm font-medium">
                {sortOptions.find((o) => o.id === sortNow)?.label}
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
            )}>
              {(close) => sortOptions.map((o) => (
                <button key={o.id} onClick={() => { pickSort(o.id); close(); }} aria-pressed={o.id === sortNow}
                  className="flex h-11 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]">
                  {o.label}
                  {o.id === sortNow && <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </button>
              ))}
            </Popover>}
            </div>
          </div>
        </div>
      )}

      <main className={`flex flex-col gap-xl ${listing ? '-mt-md' : ''}`}>
        {listing && error && (
          <Message role="alert" tab={page} seed={error} title={error === 'offline' ? "You're offline" : "Couldn't load your Q"}
            action={<button onClick={load} className={ghost}>Try again</button>}>
            {error === 'offline' ? 'Check your connection, then try again.' : error}
          </Message>
        )}
        {loading && <CardSkeletons />}
        {view.kind === 'groups' && <Groups />}
        {view.kind === 'profile' && <Profile name={{ first: me?.member.first_name ?? '', last: me?.member.last_name ?? '' }} email={email}
          onSaved={loadMe} onSignOut={() => supabase.auth.signOut()} onOpen={openItem} version={version}
          onInvites={me?.admin ? () => goPage({ kind: 'invites' }) : undefined} />}
        {view.kind === 'help' && <Help libraryOwner={!!me?.admin} />}
        {view.kind === 'invites' && <Invites />}
        {view.kind === 'incoming' && <Incoming captures={pending.captures} onRetry={pending.retry} onRemove={pending.remove} />}
        {view.kind === 'tab' && data && !loading && (
          items.length === 0
            ? (data.items.some((i) => i.status === 'to_do')
              ? <Message tab={view.tab} seed="filtered" title="Nothing matches these filters"
                  action={<button onClick={showEverything} className={ghost}>Show everything</button>}>
                  {countOf(data.items.filter((i) => i.status === 'to_do').length, view.tab)} are hidden by the {near ? 'type, distance or Q' : onTravel ? 'type, country or Q' : 'type or Q'} filters.
                </Message>
              : <Message tab={view.tab} seed="empty" title={emptyText(view.tab)}
                  action={<button onClick={() => openAdd({ x: window.innerWidth / 2 - 62, y: window.innerHeight - 58 })} className={solid}>Add something</button>}>
                  Paste a link or a screenshot, and Q works out what it is.
                </Message>)
            : view.tab === 'travel' && travelSort === 'recommended' ? travel(items)
            : view.tab === 'style' ? style(items)
            : view.tab === 'events' && eventView === 'calendar' ? <EventCalendar items={items} onOpen={openItem} />
            : grid(items)
        )}
        {/* Past events wait at the very bottom of the list. */}
        {view.kind === 'tab' && view.tab === 'events' && data && !loading && pastCount > 0 && (
          <div className="flex justify-center py-xl">
            <button onClick={() => setShowPast((v) => !v)} aria-pressed={showPast}
              className="flex h-9 items-center gap-xs rounded-full px-md text-sm font-medium text-[var(--fg-2)] ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)] hover:text-[var(--fg)]">
              {showPast ? `Hide ${pastCount} past` : `Show ${pastCount} past`}
            </button>
          </div>
        )}
      </main>

      {listing && picking && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[560px] px-lg pb-[max(env(safe-area-inset-bottom),28px)]">
          <button onClick={movePicked} disabled={picking.size === 0} className={bigSolid}>
            {picking.size === 0 ? 'Pick things to move' : `Move ${picking.size} to Design Library`}
          </button>
        </div>
      )}
      {listing && !picking && <BottomNav searching={searching} query={query} onQuery={setQuery} onSearchOpen={() => setSearching(true)}
        onSearch={() => { if (query.trim()) runSearch(query.trim()); }}
        onClose={closeSearch} onAdd={openAdd} />}
      {!adding && <BacklogToast onFinished={load} />}
      {adding && <AddSheet origin={adding} fromShare={fromShare} onClose={closeAdd} />}
      {open && <ItemDetail id={open} onClose={closeItem} onChanged={() => { load(); loadFound(); setVersion((v) => v + 1); }} onUndoable={toast} libraryOwner={!!me?.admin} />}
      {toastNode}
    </div>
    </PullToRefresh>
    {listing && searchQ && (
      // Search results sit over the tab you were on; × in the search bar (or Back) takes them away and the tab is just as you left it.
      <section role="region" aria-label={`Search results for ${searchQ}`}
        className="fixed inset-0 z-[25] overflow-y-auto overscroll-contain bg-[var(--ground)]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-xl px-md pt-lg pb-[140px] tablet:px-lg desktop:px-xl">
          {searchError ? (
            <Message role="alert" tab="content" seed={searchError} title={searchError === 'offline' ? "You're offline" : "Couldn't search your Qs"}
              action={<button onClick={loadFound} className={ghost}>Try again</button>}>
              {searchError === 'offline' ? 'Check your connection, then try again.' : searchError}
            </Message>
          ) : searchLoading ? (
            <><Skeleton className="h-10 w-2/3" /><CardSkeletons /></>
          ) : results.length === 0 ? (
            <Message tab="content" seed={searchQ} title={<>Nothing matching “{searchQ}”</>}>Try fewer words, or a place, a person or a tag.</Message>
          ) : (
            <>
              <h2 className="text-[32px] font-light tracking-[-1px]">{countOf(results.length)} matching “{searchQ}”</h2>
              {tabs.filter((t) => results.some((i) => i.tab === t.id)).map((t) => (
                <section key={t.id} className="flex flex-col gap-md">
                  <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">{sentence(t.many)}</h3>
                  {grid(results.filter((i) => i.tab === t.id))}
                </section>
              ))}
            </>
          )}
        </div>
      </section>
    )}
    </>
  );
}
