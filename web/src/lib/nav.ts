import { TABS, type TabId } from './tabs';

// Where you are in Q, kept in the browser history so Back (and the iPhone swipe) steps back inside Q
// instead of leaving it, and a reload comes back to the same screen.
// The address is a hash (#/events, #/help, #/places?item=…, #/film?q=taco), so it works on any static host.

export type Page = { kind: 'tab'; tab: TabId } | { kind: 'groups' } | { kind: 'profile' } | { kind: 'help' } | { kind: 'invites' } | { kind: 'incoming' };

export type Loc = {
  page: Page;
  open: string | null;   // the item whose detail is showing
  search: string | null; // search results laid over the page
  adding: boolean;       // the Add sheet
};

export type NavState = Loc & { depth: number; scrollY?: number };

const PAGE_SLUGS: Record<string, Page> = { help: { kind: 'help' }, shared: { kind: 'groups' }, account: { kind: 'profile' }, invites: { kind: 'invites' }, incoming: { kind: 'incoming' } };

export const HOME: Page = { kind: 'tab', tab: 'places' };

function slugOf(p: Page): string {
  if (p.kind === 'tab') return p.tab;
  return p.kind === 'groups' ? 'shared' : p.kind === 'profile' ? 'account' : p.kind === 'invites' ? 'invites' : p.kind === 'incoming' ? 'incoming' : 'help';
}

export function hashFor(l: Loc): string {
  const params = new URLSearchParams();
  if (l.open) params.set('item', l.open);
  if (l.search) params.set('q', l.search);
  const qs = params.toString();
  return `#/${slugOf(l.page)}${qs ? `?${qs}` : ''}`;
}

// Read the screen from the address, for a fresh load or a pasted link.
export function readHash(hash = window.location.hash): Loc {
  const [path, qs = ''] = hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(qs);
  const page: Page = PAGE_SLUGS[path] ?? (TABS.some((t) => t.id === path) ? { kind: 'tab', tab: path as TabId } : HOME);
  return { page, open: params.get('item'), search: params.get('q'), adding: false };
}

export function samePage(a: Page, b: Page): boolean {
  return a.kind === b.kind && (a.kind !== 'tab' || a.tab === (b as { tab: TabId }).tab);
}

export function current(): NavState | null {
  const s = window.history.state as NavState | null;
  return s && typeof s === 'object' && 'page' in s ? s : null;
}

// Remember how far down the screen was, so stepping back lands in the same place.
function stampScroll() {
  const s = current();
  if (s) window.history.replaceState({ ...s, scrollY: window.scrollY }, '', window.location.href);
}

export function push(l: Loc) {
  stampScroll();
  const depth = (current()?.depth ?? 0) + 1;
  window.history.pushState({ ...l, depth } satisfies NavState, '', hashFor(l));
}

export function replace(l: Loc) {
  const depth = current()?.depth ?? 0;
  window.history.replaceState({ ...l, depth } satisfies NavState, '', hashFor(l));
}
