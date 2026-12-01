import { useState } from 'react';
import type { Home } from '../lib/api';
import { RADII, type DistancePrefs, type Origin, type Point } from '../lib/distance';

const ring = 'relative flex h-11 items-center gap-xs pl-lg pr-[34px] text-sm font-medium';
const chev = <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="pointer-events-none absolute right-md"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;

export function DistanceFilter({ homes, value, onChange, onHere }: {
  homes: Home[]; value: DistancePrefs; onChange: (v: DistancePrefs) => void; onHere: (p: Point | null) => void;
}) {
  const [msg, setMsg] = useState('');
  const originKey = value.origin === 'nearest' ? 'nearest' : value.origin === 'here' ? 'here' : `home:${value.origin.home}`;

  function pick(key: string) {
    setMsg('');
    if (key === 'here') {
      if (!navigator.geolocation) { setMsg('This browser can’t share your location.'); return; }
      navigator.geolocation.getCurrentPosition(
        (p) => { onHere({ lat: p.coords.latitude, lng: p.coords.longitude }); onChange({ ...value, origin: 'here' }); },
        () => setMsg('Couldn’t get your location. Allow it in the browser, or add your zip or town as a home in your Profile.'),
        { maximumAge: 5 * 60_000, timeout: 10_000 },
      );
      return;
    }
    const origin: Origin = key === 'nearest' ? 'nearest' : { home: key.slice(5) };
    onChange({ ...value, origin });
  }

  return (
    <>
      <label className={ring}>
        <select aria-label="Distance" value={value.radius ?? ''} onChange={(e) => onChange({ ...value, radius: e.target.value ? Number(e.target.value) : null })}
          className="appearance-none bg-transparent font-medium outline-none">
          <option value="">Any distance</option>
          {RADII.map((r) => <option key={r} value={r}>{r} miles</option>)}
        </select>{chev}
      </label>
      {value.radius != null && (
        <label className={ring}>
          <span className="text-[var(--fg-2)]">of</span>
          <select aria-label="Distance from" value={originKey} onChange={(e) => pick(e.target.value)} className="bg-transparent font-medium outline-none">
            <option value="nearest">My nearest home</option>
            {homes.map((h) => <option key={h.id} value={`home:${h.id}`}>{h.label}</option>)}
            <option value="here">My location now</option>
          </select>
        </label>
      )}
      {msg && <p role="status" className="basis-full text-sm text-[var(--fg-2)]">{msg}</p>}
    </>
  );
}
