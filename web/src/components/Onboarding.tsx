import { useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
import { Logo } from './Logo';

const field = 'h-11 w-full rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]';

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
        setMsg(`Couldn't find "${location}". You can add it later in your Profile.`);
        setTimeout(onDone, 2500);
      } else onDone();
    } catch (err) {
      setMsg((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center gap-xl px-md py-xl">
      <Logo size={48} />
      <div className="flex flex-col gap-xs">
        <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Welcome to your Q</h1>
        <p className="text-[var(--fg-2)]">Your name, and where you live. That's it.</p>
      </div>
      <form onSubmit={save} className="flex flex-col gap-lg">
        <label className="flex flex-col gap-xs">
          <span className="text-sm font-medium">First name</span>
          <input value={first} onChange={(e) => setFirst(e.target.value)} required autoFocus autoComplete="given-name" className={field} />
        </label>
        <label className="flex flex-col gap-xs">
          <span className="text-sm font-medium">Last name <span className="font-normal text-[var(--fg-2)]">(optional)</span></span>
          <input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" className={field} />
        </label>
        <label className="flex flex-col gap-xs">
          <span className="text-sm font-medium">Where do you live? <span className="font-normal text-[var(--fg-2)]">(recommended)</span></span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Town or zip, e.g. Santa Cruz, CA" autoComplete="address-level2" className={field} />
          <span className="text-sm text-[var(--fg-2)]">Used to show how far places are, and to sort nearby from travel. Add more homes in your Profile.</span>
        </label>
        {msg && <p role="status" className="text-sm">{msg}</p>}
        <button disabled={busy || !first.trim()} className="h-11 rounded-sm bg-[var(--fg)] text-base font-medium text-[var(--ground)] disabled:opacity-60">
          {busy ? 'Saving…' : 'Start my Q'}
        </button>
      </form>
    </main>
  );
}
