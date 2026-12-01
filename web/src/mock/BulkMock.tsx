// Dev-only mock of bulk screenshot upload (not wired in). Open /mock-bulk.html?s=<id> or with no ?s for all screens.
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import { Logo, LogoSpinner, QMark } from '../components/Logo';
import { bigGhost, bigSolid, group, note, row, rowAction, rule } from '../components/ui';

const COLORS = ['#0a4947', '#6c1e56', '#00578f', '#23204c', '#942976', '#1e3239', '#00375a', '#451337', '#3e6064'];
const ACCENTS = ['#6bcd72', '#cfd860', '#c37ea2', '#6bb0cd', '#e6e6e6'];

// A stand-in screenshot: a phone-shaped tile with a picture block and a few text lines.
function Shot({ i, className = '' }: { i: number; className?: string }) {
  const bg = COLORS[(i * 7) % COLORS.length];
  const ac = ACCENTS[(i * 3) % ACCENTS.length];
  return (
    <span className={`relative block aspect-[9/16] overflow-hidden rounded-[10px] ${className}`} style={{ background: bg }}>
      <span className="absolute inset-x-[10%] top-[12%] h-[38%] rounded-[6px] opacity-80" style={{ background: ac }} />
      <span className="absolute left-[10%] top-[56%] h-[5%] w-[70%] rounded-full bg-white/70" />
      <span className="absolute left-[10%] top-[65%] h-[4%] w-[50%] rounded-full bg-white/40" />
      <span className="absolute left-[10%] top-[73%] h-[4%] w-[60%] rounded-full bg-white/30" />
    </span>
  );
}

function Bar({ value, total, soft }: { value: number; total: number; soft?: number }) {
  return (
    <span className="relative block h-[10px] w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--fg)_14%,transparent)]" role="progressbar" aria-valuenow={value} aria-valuemax={total}>
      {soft != null && <span className="absolute inset-y-0 left-0 rounded-full bg-[color-mix(in_srgb,var(--label)_40%,transparent)]" style={{ width: `${(soft / total) * 100}%` }} />}
      <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--label)]" style={{ width: `${(value / total) * 100}%` }} />
    </span>
  );
}

const check = <svg width="18" height="18" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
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
      <div className="flex flex-col gap-sm">
        <div className={group}>
          <div className={`${row} py-md`}><span className="text-[var(--fg-2)]">In Photos, open Screenshots, tap Select, then drag across rows to pick lots at once.</span></div>
        </div>
        <p className={note}>Screenshots with nothing to file, like texts or receipts, are deleted once they're read. Only you see what's in them.</p>
      </div>
      <div className="mt-auto flex flex-col gap-sm">
        <button className={bigGhost}>Skip for now</button>
        <p className="text-center text-sm text-[var(--fg-2)]">You can do this later from Add.</p>
      </div>
    </Page>
  );
}

// 2. Picked: what's about to happen, before anything is sent.
function Picked() {
  return (
    <Page>
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">500 screenshots</h1>
        <p className="text-[var(--fg-2)]">Sending takes about 4 minutes on Wi-Fi. Then <QMark /> reads them in the background, which takes a few hours. Things show up in your <QMark /> as they're found.</p>
      </div>
      <div className="relative">
        <ul className="grid grid-cols-5 gap-[6px]">
          {Array.from({ length: 20 }, (_, i) => <li key={i}><Shot i={i} /></li>)}
        </ul>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[var(--ground)]" />
      </div>
      <div className={group}>
        <div className={row}><span>Picked</span><span className="text-[var(--fg-2)]">500</span></div>
        <div className={`${row} ${rule}`}><span>Already in your <QMark /></span><span className="text-[var(--fg-2)]">12, skipped</span></div>
        <div className={`${row} ${rule}`}><span>Size after shrinking</span><span className="text-[var(--fg-2)]">140 MB</span></div>
      </div>
      <div className="mt-auto flex flex-col gap-sm">
        <button className={bigSolid}>Send 488 screenshots</button>
        <button className="h-12 text-base font-medium text-[var(--fg-2)]">Choose different ones</button>
      </div>
    </Page>
  );
}

// 3. Sending: the one part that needs Q open.
function Sending() {
  return (
    <Page>
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Sending…</h1>
        <p className="text-[var(--fg-2)]">Keep <QMark /> open until this is done. If you leave, it picks up where it stopped next time you open <QMark />.</p>
      </div>
      <div className="flex flex-col gap-md rounded-[28px] bg-[var(--panel)] p-lg">
        <div className="flex items-baseline justify-between">
          <span className="text-[44px] leading-none font-light tracking-[-1px]">180<span className="text-[22px] text-[var(--fg-2)]"> of 488</span></span>
          <span className="text-sm text-[var(--fg-2)]">About 3 min left</span>
        </div>
        <Bar value={180} total={488} />
        <ul className="grid grid-cols-6 gap-[6px]">
          {Array.from({ length: 12 }, (_, i) => (
            <li key={i} className="relative">
              <Shot i={i + 40} className={i > 8 ? 'opacity-35' : ''} />
              {i <= 8 && <span className="absolute right-[3px] bottom-[3px] flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[var(--label)] text-[var(--ground)]">{check}</span>}
            </li>
          ))}
        </ul>
      </div>
      <div className={group}>
        <div className={row}><span>Sent</span><span className="text-[var(--fg-2)]">180</span></div>
        <div className={`${row} ${rule}`}><span>Read so far</span><span className="text-[var(--fg-2)]">24, with 9 things found</span></div>
      </div>
      <div className="mt-auto flex flex-col gap-sm">
        <button className={bigGhost}>Pause</button>
      </div>
    </Page>
  );
}

// 4. Your Q while it reads: a card at the top of the list. Tapping it opens the progress page.
function ReadingCard() {
  const cards = ['Tartine morning buns', 'Past Lives', 'Kindred, Octavia Butler', 'Dandelion Chocolate', 'Point Reyes lighthouse', 'Mitski at the Greek'];
  return (
    <Page className="gap-lg pt-xl">
      <div className="flex items-center justify-between">
        <span className="h-11 w-11 rounded-full ring-2 ring-[var(--fg-2)] opacity-60" />
        <Logo size={36} />
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--fg-2)] text-sm font-medium text-[var(--ground)]">DC</span>
      </div>
      <button className="flex flex-col gap-sm rounded-[24px] bg-[var(--panel)] p-lg text-left">
        <span className="flex items-center gap-md">
          <LogoSpinner size={34} label="Reading" className="shrink-0 text-[var(--label)]" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">Reading your backlog</span>
            <span className="text-sm text-[var(--fg-2)]">212 of 488 read · 61 things found</span>
          </span>
          <span className="text-sm text-[var(--fg-2)]">~2 hr</span>
        </span>
        <Bar value={212} total={488} />
      </button>
      <ul className="grid grid-cols-2 gap-md">
        {cards.map((t, i) => (
          <li key={t} className="flex flex-col overflow-hidden rounded-sm bg-[var(--panel)]">
            <span className="block aspect-square w-full" style={{ background: COLORS[(i * 4 + 1) % COLORS.length] }} />
            <span className="flex flex-col gap-[2px] p-md"><span className="font-medium leading-snug">{t}</span><span className="text-sm text-[var(--fg-2)]">Just added</span></span>
          </li>
        ))}
      </ul>
    </Page>
  );
}

// 5. Done: a summary, with the one thing worth doing next.
function Done() {
  return (
    <Page>
      <div className="flex flex-col gap-xs">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--label)] text-[var(--ground)]"><svg width="28" height="28" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <h1 className="pt-md text-[38px] leading-tight font-light tracking-[-1px]">143 things in your <QMark weight="light" /></h1>
        <p className="text-[var(--fg-2)]">All 500 screenshots are read.</p>
      </div>
      <div className={group}>
        <div className={row}><span>Found something</span><span className="text-[var(--fg-2)]">171 screenshots</span></div>
        <div className={`${row} ${rule}`}><span>Already in <QMark /></span><span className="text-[var(--fg-2)]">12</span></div>
        <div className={`${row} ${rule}`}><span>Nothing to file</span><span className="text-[var(--fg-2)]">309, deleted</span></div>
        <div className={`${row} ${rule}`}><span>Couldn't read</span><span className="flex items-center gap-sm"><span className="text-[var(--fg-2)]">8</span><button className={rowAction}>Try again</button></span></div>
      </div>
      <p className={note}>171 screenshots found 143 things, because some showed the same place twice.</p>
      <div className="mt-auto flex flex-col gap-sm">
        <button className={bigSolid}>See what's new</button>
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

// 7. Trouble: some didn't send (offline or too big), shown when sending stops.
function Trouble() {
  return (
    <Page>
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Paused at 312</h1>
        <p className="text-[var(--fg-2)]">You went offline. The 312 that were sent are safe and being read.</p>
      </div>
      <div className="flex flex-col gap-md rounded-[28px] bg-[var(--panel)] p-lg">
        <div className="flex items-baseline justify-between">
          <span className="text-[44px] leading-none font-light tracking-[-1px]">312<span className="text-[22px] text-[var(--fg-2)]"> of 488</span></span>
        </div>
        <Bar value={312} total={488} />
      </div>
      <div className={group}>
        <div className={row}><span>Waiting to send</span><span className="text-[var(--fg-2)]">173</span></div>
        <div className={`${row} ${rule}`}><span>Not a picture</span><span className="text-[var(--fg-2)]">2, skipped</span></div>
        <div className={`${row} ${rule}`}><span>Over 10 MB</span><span className="text-[var(--fg-2)]">1, skipped</span></div>
      </div>
      <p className={note}>Sending carries on by itself when you're back online.</p>
      <div className="mt-auto flex flex-col gap-sm">
        <button className={bigSolid}>Try now</button>
        <button className="h-12 text-base font-medium text-[var(--fg-2)]">Stop here</button>
      </div>
    </Page>
  );
}

const SCREENS: { id: string; label: string; el: ReactNode }[] = [
  { id: 'onboard', label: '1 · Onboarding step', el: <OnboardBacklog /> },
  { id: 'picked', label: '2 · Picked', el: <Picked /> },
  { id: 'sending', label: '3 · Sending', el: <Sending /> },
  { id: 'reading', label: '4 · Reading, in your Q', el: <ReadingCard /> },
  { id: 'done', label: '5 · Done', el: <Done /> },
  { id: 'add', label: '6 · Later, from Add', el: <AddSheetEntry /> },
  { id: 'trouble', label: '7 · Offline mid-send', el: <Trouble /> },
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
