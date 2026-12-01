import { useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
import { Logo, QMark } from './Logo';
import { bigSolid, group, note, row, rule } from './ui';

const input = 'min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-[var(--fg-2)]';

// First run: a name for shares ("Shared by Nick"), and a home town so distances and Travel work.
export function Onboarding({ initial, onDone }: { initial: { first: string; last: string }; onDone: () => void }) {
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
      <Logo size={48} />
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Welcome to your <QMark weight="light" /></h1>
        <p className="text-[var(--fg-2)]">Your name, and where you live. That's it.</p>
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
