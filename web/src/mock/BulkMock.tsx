// Dev-only mock of bulk screenshot upload (not wired in). Open /mock-bulk.html?s=<id> or with no ?s for all screens.
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import { Logo, QMark } from '../components/Logo';
import { bigGhost, note } from '../components/ui';
import { ToastView } from '../components/BacklogToast';

const COLORS = ['#0a4947', '#6c1e56', '#00578f', '#23204c', '#942976', '#1e3239', '#00375a', '#451337', '#3e6064'];
const photos = <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-9 9" /></svg>;
const stack = <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="6" y="6" width="14" height="14" rx="2.5" /><path d="M3 15V5.5A2.5 2.5 0 0 1 5.5 3H15" /></svg>;

function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main className={`flex min-h-[844px] flex-col gap-xl px-lg pt-2xl pb-xl ${className}`}>{children}</main>;
}

// 1. Onboarding, step 2 of 2. Shown after name and home, once.
function OnboardBacklog() {
  return (
    <Page>
      <div className="flex items-center justify-between">
        <Logo size={40} />
        <span className="text-sm text-[var(--fg-2)]">2 of 2</span>
      </div>
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Bring your backlog</h1>
        <p className="text-[var(--fg-2)]">All those screenshots of places, shows, books and things to buy. Pick up to 500 and <QMark /> files what it finds.</p>
      </div>
      <button className="flex items-center gap-md rounded-[28px] bg-[var(--panel)] p-md text-left">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)]">{photos}</span>
        <span className="flex flex-col">
          <span className="text-lg font-medium">Choose screenshots</span>
          <span className="text-sm text-[var(--fg-2)]">Up to 500 now. 30 a day after that.</span>
        </span>
      </button>
      <p className={note}>In Photos, open Screenshots, tap Select, then drag across rows to pick lots at once. Screenshots with nothing to file, like texts or receipts, are deleted once they're read.</p>
      <div className="mt-auto flex flex-col gap-sm">
        <button className={bigGhost}>Skip for now</button>
        <p className="text-center text-sm text-[var(--fg-2)]">You can do this later from Add.</p>
      </div>
    </Page>
  );
}

// 6. Add sheet: the backlog entry sits under Screenshots until the allowance is used.
function AddSheetEntry() {
  const soft = 'bg-[color-mix(in_srgb,var(--ground)_9%,transparent)]';
  return (
    <div className="relative min-h-[844px] bg-[var(--ground)]">
      <div className="absolute inset-x-0 bottom-0 top-[56px] flex flex-col rounded-t-[32px] bg-[var(--fg)] text-[var(--ground)]">
        <div className="flex flex-col gap-lg px-lg pt-md">
          <span className="mx-auto h-[5px] w-10 rounded-full bg-[var(--ground)] opacity-20" />
          <div className="flex items-center justify-between">
            <h2 className="text-[34px] leading-tight font-light tracking-[-1px]">Add to your <QMark weight="light" /></h2>
            <span className={`flex h-11 w-11 items-center justify-center rounded-full ${soft}`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></span>
          </div>
          <div className={`flex h-16 items-center rounded-full p-[6px] pl-lg ${soft}`}>
            <span className="flex-1 text-lg opacity-55">Paste a link</span>
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[var(--ground)] text-[var(--fg)]"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          </div>
          <div className={`flex flex-col rounded-[28px] ${soft}`}>
            <div className="flex items-center gap-md p-md">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--ground)] text-[var(--fg)]">{photos}</span>
              <span className="flex flex-col"><span className="text-lg font-medium">Screenshots</span><span className="text-sm opacity-70">Posts, lists, menus. Up to 20 at once.</span></span>
            </div>
            <div className="mx-md border-t border-[color-mix(in_srgb,var(--ground)_14%,transparent)]" />
            <div className="flex items-center gap-md p-md">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full ring-2 ring-[var(--ground)]">{stack}</span>
              <span className="flex flex-col"><span className="text-lg font-medium">Your backlog</span><span className="text-sm opacity-70">Up to 500 old screenshots, once.</span></span>
            </div>
          </div>
          <p className="text-sm opacity-70">You can add 30 more today.</p>
        </div>
      </div>
    </div>
  );
}

// The only progress UI: a toast over the list, in four states.
const close = <button aria-label="Close" className="-m-sm flex h-11 w-11 shrink-0 items-center justify-center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>;
const TOASTS: Record<string, { spinner: boolean; line: ReactNode; action?: ReactNode }> = {
  'toast-sending': { spinner: true, line: <>Sending your backlog: 180 of 488. Keep <QMark /> open.</> },
  'toast-paused': { spinner: false, line: <>Backlog paused at 312 of 488. It carries on when you're back online.</>, action: <button className="shrink-0 font-medium text-[var(--label)]">Try now</button> },
  'toast-reading': { spinner: true, line: <>Reading your backlog: 212 of 488 done, 61 things found.</> },
  'toast-done': { spinner: false, line: <>Backlog done. 143 things added to your <QMark />. 309 screenshots ignored, with nothing to file.</>, action: close },
};
function ListWithToast({ id }: { id: string }) {
  const t = TOASTS[id];
  const cards = ['Tartine morning buns', 'Past Lives', 'Kindred, Octavia Butler', 'Dandelion Chocolate', 'Point Reyes lighthouse', 'Mitski at the Greek'];
  return (
    <div data-page="places" className="relative min-h-[844px] bg-[var(--ground)] text-[var(--fg)]">
      <div className="flex flex-col gap-lg px-lg pt-xl">
        <div className="flex items-center justify-between">
          <span className="h-11 w-11 rounded-full ring-2 ring-[var(--fg-2)] opacity-60" />
          <Logo size={36} />
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--fg-2)] text-sm font-medium text-[var(--ground)]">DC</span>
        </div>
        <h2 className="text-[32px] font-light tracking-[-1px]">Places</h2>
        <ul className="grid grid-cols-2 gap-md">
          {cards.map((c, i) => (
            <li key={c} className="flex flex-col overflow-hidden rounded-sm bg-[var(--panel)]">
              <span className="block aspect-square w-full" style={{ background: COLORS[(i * 4 + 2) % COLORS.length] }} />
              <span className="flex flex-col gap-[2px] p-md"><span className="font-medium leading-snug">{c}</span><span className="text-sm text-[var(--fg-2)]">Just added</span></span>
            </li>
          ))}
        </ul>
      </div>
      <span className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[var(--ground)]" />
      <ToastView {...t} className="absolute inset-x-md bottom-[100px] mx-auto" />
      <span className="absolute bottom-[28px] left-1/2 flex h-14 w-[200px] -translate-x-1/2 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)] text-lg font-medium">+ Add · Search</span>
    </div>
  );
}

const SCREENS: { id: string; label: string; el: ReactNode }[] = [
  { id: 'onboard', label: '1 · Onboarding step 2', el: <OnboardBacklog /> },
  { id: 'add', label: '2 · Later, from Add', el: <AddSheetEntry /> },
  { id: 'toast-sending', label: '3 · Toast: sending', el: <ListWithToast id="toast-sending" /> },
  { id: 'toast-reading', label: '4 · Toast: reading', el: <ListWithToast id="toast-reading" /> },
  { id: 'toast-done', label: '5 · Toast: done', el: <ListWithToast id="toast-done" /> },
  { id: 'toast-paused', label: '6 · Toast: offline', el: <ListWithToast id="toast-paused" /> },
];

function Mock() {
  const s = new URLSearchParams(location.search).get('s');
  const one = SCREENS.find((x) => x.id === s);
  if (one) return <div className="w-[390px]">{one.el}</div>;
  return (
    <div className="flex flex-wrap gap-xl bg-[var(--color-ink)] p-xl">
      {SCREENS.map((x) => (
        <figure key={x.id} className="flex flex-col gap-sm">
          <figcaption className="text-sm text-[var(--fg-2)]">{x.label}</figcaption>
          <div className="w-[390px] overflow-hidden rounded-[28px] bg-[var(--ground)]">{x.el}</div>
        </figure>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Mock /></StrictMode>);
