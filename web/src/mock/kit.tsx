import { useEffect, type ReactNode } from 'react';
import type { Item } from '../lib/api';
import { TABS, countOf, type TabId } from '../lib/tabs';
import { Logo } from '../components/Logo';
import { Avatar, GroupsButton, HelpButton } from '../components/TopBarIcons';
import { BottomNav } from '../components/BottomNav';
import { IncomingButton } from '../components/Pending';
import { Pattern } from '../components/Pattern';
import { OnImage } from '../components/ItemCard';

// Static pieces of the Q screens, for the edge-case mocks only. Nothing here talks to the Q API.
const noop = () => {};

export function item(id: string, title: string, tab: TabId, extra: Partial<Item> = {}): Item {
  return {
    id, kind: 'place', intent: null, title, creator: null, year: null, url: null, links: {}, address: null, topics: [], subtype: null,
    expires_at: null, price_text: null, in_library: false, status: 'to_do', tags: [], saved: true, private: false, added_by_me: true,
    shares: null, times_seen: 1, last_seen: null, image_url: null, tab, ...extra,
  };
}

export const family = { group: 'Family', group_id: 'g1', by: 'Teo', mine: false, note: null, at: '2026-11-28' };

// Sets the page colours the way App does (data-page on body).
export function Page({ page, children, list = true }: { page: string; children: ReactNode; list?: boolean }) {
  useEffect(() => { document.body.dataset.page = page; }, [page]);
  return (
    <div className={`mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg ${list ? 'pb-[140px]' : ''}`}>{children}</div>
  );
}

export function TopBar({ groups = false, help = false, incoming }: { groups?: boolean; help?: boolean; incoming?: [number, number] }) {
  return (
    <header className="grid grid-cols-[1fr_auto_1fr] items-center">
      <span className="justify-self-start"><HelpButton onClick={noop} current={help} /></span>
      <span className="leading-none"><Logo size={36} /></span>
      <span className="flex items-center gap-xs justify-self-end">
        {incoming && <IncomingButton reading={incoming[0]} failed={incoming[1]} onClick={noop} />}
        <GroupsButton onClick={noop} current={groups} />
        <span className="ml-xs"><Avatar text="NC" name="Nick Cristea" onProfile={noop} /></span>
      </span>
    </header>
  );
}

export function CloseBar() {
  return (
    <header className="flex items-center justify-end">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--panel)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
      </span>
    </header>
  );
}

export function Tabs({ active }: { active: TabId }) {
  return (
    <nav aria-label="Tabs" className="-mx-md overflow-hidden px-md">
      <ul className="flex gap-lg whitespace-nowrap">
        {TABS.map((t) => (
          <li key={t.id}>
            <span className={`pb-xs text-lg ${t.id === active ? 'border-b-2 border-[var(--label)] font-medium' : 'text-[var(--fg-2)]'}`}>{t.label}</span>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const caret = <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;

export function Pills({ left = 'All types', right = 'Any distance', third }: { left?: string; right?: string; third?: ReactNode }) {
  return (
    <div className="seg">
      <span><button className="flex h-11 items-center justify-center gap-xs text-base font-medium">{left}{caret}</button></span>
      <span><button className="flex h-11 items-center justify-center gap-xs text-base font-medium">{right}{caret}</button></span>
      {third && <span>{third}</span>}
    </div>
  );
}

export function Showing({ n, tab, from = '3 Qs' }: { n: number; tab: TabId; from?: string }) {
  return (
    <div className="menu-row">
      <div className="text-sm text-[var(--fg-2)]">Showing {countOf(n, tab)} from <span className="inline-flex items-center gap-[3px] font-medium text-[var(--fg)]">{from}{caret}</span></div>
      <span className="flex h-8 shrink-0 items-center gap-xs text-sm font-medium">Newest first{caret}</span>
    </div>
  );
}

// The sticky list header: top bar, tabs, the filter pill and the Showing line.
export function ListHead({ tab, n, pills, below, incoming }: { tab: TabId; n: number; pills?: ReactNode; below?: ReactNode; incoming?: [number, number] }) {
  return (
    <>
      <div className="flex flex-col gap-lg"><TopBar incoming={incoming} /><Tabs active={tab} /></div>
      <div className="flex flex-col gap-xl">
        <div className="flex flex-wrap items-center gap-sm py-md">{pills ?? <Pills />}</div>
        <div className="flex flex-col gap-sm">
          <Showing n={n} tab={tab} />
          {below}
        </div>
      </div>
    </>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-md min-[400px]:grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4">{children}</div>;
}

export function Nav() {
  return <BottomNav searching={false} query="" onQuery={noop} onSearchOpen={noop} onSearch={noop} onClose={noop} onAdd={noop} />;
}

// The top of the item detail sheet: picture, who shared it, title, byline, place and the main actions.
export function DetailTop({ it, byline, actions }: { it: Item; byline?: string; actions?: ReactNode }) {
  const shared = it.shares?.find((s) => !s.mine);
  return (
    <>
      <div className="relative -mx-md -mt-lg">
        <Pattern tab={it.tab} kind={it.kind} title={it.title} className="h-[300px] w-full" />
        {shared && <OnImage big>Shared by {shared.by} in {shared.group} Q</OnImage>}
        <span className="absolute top-[12px] right-md flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </span>
      </div>
      <div className="flex flex-col gap-sm px-xs">
        <h1 className="text-[34px] leading-tight font-light tracking-[-0.5px]">{it.title}</h1>
        {byline && <p className="text-lg text-[var(--fg-2)]">{byline}</p>}
        {it.address && <p className="flex items-center gap-sm text-lg text-[var(--fg-2)]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>{it.address}</p>}
      </div>
      {actions && <div className="flex gap-sm px-xs">{actions}</div>}
    </>
  );
}

export const bigPrimary = 'flex h-14 flex-1 items-center justify-center rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)]';
export const bigSecondary = 'flex h-14 flex-1 items-center justify-center rounded-full text-lg font-medium ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]';
// Full-width versions for buttons stacked one above the other.
export const bigFull = 'flex h-14 w-full items-center justify-center rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)]';
export const bigFullOutline = 'flex h-14 w-full items-center justify-center rounded-full text-lg font-medium ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]';
export const label = 'px-xs text-sm tracking-[0.12em] uppercase text-[var(--label)]';
