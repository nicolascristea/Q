import { useEffect, useState } from 'react';
import { account, type Me } from '../lib/api';
import { geocode } from '../lib/geocode';

// Profile section: the homes that decide what counts as nearby, a road trip or far away.
export function Homes() {
  const [me, setMe] = useState<Me | null>(null);
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [msg, setMsg] = useState('');
  const load = () => account.me().then(setMe).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      setMsg('Looking it up…');
      const at = await geocode(address);
      if (!at) { setMsg(`Couldn't find "${address}". Try a town and state, e.g. San Rafael, CA, or a zip code.`); return; }
      const r = await account.addHome(label, address, at);
      setMsg(`Added ${r.home.label}: ${r.matched}`); setLabel(''); setAddress(''); load();
    } catch (err) { setMsg((err as Error).message); }
  }

  return (
    <section className="flex max-w-[450px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Homes</h2>
      <p className="text-[var(--fg-2)]">
        Places within {me?.member.local_miles ?? 100} miles of a home show in Places. Up to {me?.member.road_trip_miles ?? 450} miles is a road trip, and anything farther is far away.
      </p>
      <ul className="flex flex-col gap-sm">
        {me?.homes.map((h) => (
          <li key={h.id} className="flex items-center justify-between rounded-sm bg-[var(--panel)] px-md py-sm shadow-inset-subtle">
            <span>{h.label}</span>
            <button onClick={() => account.removeHome(h.id).then(load)} className="text-sm text-[var(--fg-2)] underline underline-offset-4">Remove</button>
          </li>
        ))}
        {me && me.homes.length === 0 && <li className="text-[var(--fg-2)]">No homes yet, so every place shows in Places.</li>}
      </ul>
      <form onSubmit={add} className="flex flex-col gap-sm">
        <label htmlFor="home-label" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Name</label>
        <input id="home-label" required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Tahoe"
          className="h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />
        <label htmlFor="home-address" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Town or address</label>
        <input id="home-address" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Tahoe City, CA"
          className="h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />
        <button className="h-10 rounded-sm bg-[var(--fg)] font-medium text-[var(--ground)]">Add home</button>
      </form>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>
  );
}
