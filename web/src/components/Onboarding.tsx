import { useRef, useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
import { Logo, QMark } from './Logo';
import { bigGhost, bigSolid, group, note, row, rule } from './ui';
import { BACKLOG_MAX, startBacklog } from '../lib/backlog';

const input = 'min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-[var(--fg-2)]';

// First run: a name for shares ("Shared by Nick"), and a home town so distances and Travel work.
// Then, once, the chance to bring a backlog of old screenshots.
export function Onboarding({ initial, onDone }: { initial: { first: string; last: string }; onDone: () => void }) {
  const [step, setStep] = useState<'profile' | 'backlog'>('profile');
  if (step === 'backlog') return <BacklogStep onDone={onDone} />;
  return <ProfileStep initial={initial} onDone={() => setStep('backlog')} />;
}

function ProfileStep({ initial, onDone }: { initial: { first: string; last: string }; onDone: () => void }) {
  const [first, setFirst] = useState(initial.first);
  const [last, setLast] = useState(initial.last);
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!first.trim()) return;
    setBusy(true); setMsg('');
    try {
      const at = location.trim() ? await geocode(location) : null;
      const r = await account.saveProfile({ first_name: first, last_name: last, location, ...(at ? { lat: at.lat, lng: at.lng } : {}) });
      if (r.location_found === false) {
        setMsg(`Couldn't find "${location}". You can add it later in Account.`);
        setTimeout(onDone, 2500);
      } else onDone();
    } catch (err) {
      setMsg((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl">
      {/* The Q centred over the welcome, like the sign-in and invite screens. */}
      <div className="flex flex-col items-center gap-lg text-center">
        <Logo size={72} />
        <div className="flex flex-col gap-xs">
          <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Welcome to your <QMark weight="light" /></h1>
          <p className="text-[var(--fg-2)]">Your name, and where you live. That's it.</p>
        </div>
      </div>
      <form onSubmit={save} className="flex flex-col gap-xl">
        <div className="flex flex-col gap-sm">
          <div className={group}>
            <label className={row}><span className="text-[var(--fg-2)]">First name</span>
              <input value={first} onChange={(e) => setFirst(e.target.value)} required autoFocus autoComplete="given-name" placeholder="Required" className={input} /></label>
            <label className={`${row} ${rule}`}><span className="text-[var(--fg-2)]">Last name</span>
              <input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" placeholder="Optional" className={input} /></label>
          </div>
          <p className={note}>Your first name is how people in your shared Qs see what you share.</p>
        </div>
        <div className="flex flex-col gap-sm">
          <div className={group}>
            <label className={row}><span className="shrink-0 text-[var(--fg-2)]">Home</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Town or zip" autoComplete="address-level2" className={input} /></label>
          </div>
          <p className={note}>Shows how far places are, and sorts nearby from travel. You can add more homes in Account.</p>
        </div>
        {msg && <p role="status" className="px-lg text-sm">{msg}</p>}
        <button disabled={busy || !first.trim()} className={bigSolid}>{busy ? 'Saving…' : <>Start my <QMark weight="medium" /></>}</button>
      </form>
    </main>
  );
}

// Step 2: pick up to 500 old screenshots. Sending starts straight away and a toast follows it from the list.
export function BacklogStep({ onDone }: { onDone: () => void }) {
  const picker = useRef<HTMLInputElement>(null);
  function picked(files: FileList | null) {
    const list = [...(files ?? [])].slice(0, BACKLOG_MAX);
    if (list.length === 0) return;
    void startBacklog(list);
    onDone();
  }
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl">
      <div className="flex items-center justify-between">
        <Logo size={48} />
        <span className="text-sm text-[var(--fg-2)]">2 of 2</span>
      </div>
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Bring your backlog</h1>
        <p className="text-[var(--fg-2)]">All those screenshots of places, shows, books and things to buy. Pick up to {BACKLOG_MAX} and <QMark /> files what it finds.</p>
      </div>
      <div className="flex flex-col gap-sm">
        <button onClick={() => picker.current?.click()} className="flex items-center gap-md rounded-[28px] bg-[var(--panel)] p-md text-left">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-9 9" /></svg>
          </span>
          <span className="flex flex-col">
            <span className="text-lg font-medium">Choose screenshots</span>
            <span className="text-sm text-[var(--fg-2)]">Up to {BACKLOG_MAX} now. 30 a day after that.</span>
          </span>
        </button>
        <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => picked(e.target.files)} />
        <p className={note}>In Photos, open Screenshots, tap Select, then drag across rows to pick lots at once. Screenshots with nothing to file, like texts or receipts, are deleted once they're read.</p>
      </div>
      <div className="flex flex-col gap-sm">
        <button onClick={onDone} className={bigGhost}>Skip for now</button>
        <p className="text-center text-sm text-[var(--fg-2)]">You can do this later from Add.</p>
      </div>
    </main>
  );
}
