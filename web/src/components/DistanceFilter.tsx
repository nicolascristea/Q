import { useState, type ReactNode } from 'react';
import type { Home } from '../lib/api';
import { RADII, type DistancePrefs, type Origin, type Point } from '../lib/distance';
import { Popover } from './Popover';
import { tick } from './ui';

const chev = <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
const item = 'flex h-11 shrink-0 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]';

// A pill trigger in the filter row, with the same hanging menu as the Type filter.
function Menu({ label, text, children }: { label: string; text: ReactNode; children: (close: () => void) => ReactNode }) {
  return (
    <Popover label={label} trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className="flex h-11 min-w-0 items-center gap-xs whitespace-nowrap px-lg text-sm font-medium">
        {text}{chev}
      </button>
    )}>
      {children}
    </Popover>
  );
}

// Distance: how far, and (once a distance is picked) from where. Each is its own pill in the filter row.
export function DistanceFilter({ homes, value, onChange, onHere }: {
  homes: Home[]; value: DistancePrefs; onChange: (v: DistancePrefs) => void; onHere: (p: Point | null) => void;
}) {
  const [msg, setMsg] = useState('');
  const [locating, setLocating] = useState(false);
  const originKey = value.origin === 'nearest' ? 'nearest' : value.origin === 'here' ? 'here' : `home:${value.origin.home}`;
  const origins = [
    { key: 'nearest', label: 'My nearest home', short: 'nearest home' },
    ...homes.map((h) => ({ key: `home:${h.id}`, label: h.label, short: h.label })),
    { key: 'here', label: 'My location now', short: 'here' },
  ];

  // "My location now" asks the browser; the menu stays open until it answers, and shows why if it can't.
  function pick(key: string, close: () => void) {
    setMsg('');
    if (key === 'here') {
      if (!navigator.geolocation) { setMsg('This browser can’t share your location.'); return; }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (p) => { setLocating(false); onHere({ lat: p.coords.latitude, lng: p.coords.longitude }); onChange({ ...value, origin: 'here' }); close(); },
        () => { setLocating(false); setMsg('Couldn’t get your location. Allow it in the browser, or add your town as a home in your Profile.'); },
        { maximumAge: 5 * 60_000, timeout: 10_000 },
      );
      return;
    }
    const origin: Origin = key === 'nearest' ? 'nearest' : { home: key.slice(5) };
    onChange({ ...value, origin });
    close();
  }

  return (
    <>
      <Menu label="Distance" text={value.radius == null ? 'Any distance' : `${value.radius} miles`}>
        {(close) => [{ r: null as number | null, label: 'Any distance' }, ...RADII.map((r) => ({ r: r as number | null, label: `${r} miles` }))].map((o) => (
          <button key={o.label} onClick={() => { onChange({ ...value, radius: o.r }); close(); }} aria-pressed={o.r === value.radius} className={item}>
            {o.label}{o.r === value.radius && tick}
          </button>
        ))}
      </Menu>
      {value.radius != null && (
        <Menu label="Distance from" text={<><span className="font-normal text-[var(--fg-2)]">of</span> <span className="truncate">{origins.find((o) => o.key === originKey)?.short}</span></>}>
          {(close) => (
            <>
              {origins.map((o) => (
                <button key={o.key} onClick={() => pick(o.key, close)} aria-pressed={o.key === originKey} className={item}>
                  {o.key === 'here' && locating ? 'Finding you…' : o.label}{o.key === originKey && tick}
                </button>
              ))}
              {msg && <p role="alert" className="px-md py-sm text-sm text-[var(--fg-2)]">{msg}</p>}
            </>
          )}
        </Menu>
      )}
    </>
  );
}
