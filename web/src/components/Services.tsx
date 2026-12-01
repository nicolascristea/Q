import { useState } from 'react';
import { COUNTRIES, MUSIC_SERVICES, VIDEO_SERVICES, loadServices, saveServices, validLibrary, type ServicePrefs } from '../lib/services';
import { Pick, group, row, rule, heading } from './Profile';

const note = 'px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]';
const tick = <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0 text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// One tappable row per service, ticked on the right when it's on.
function Toggles({ items }: { items: { id: string; label: string; on: boolean; flip: () => void }[] }) {
  return (
    <div className={group}>
      {items.map((s, i) => (
        <button key={s.id} role="checkbox" aria-checked={s.on} onClick={s.flip} className={`${row} w-full text-left ${i ? rule : ''}`}>
          <span>{s.label}</span>{s.on && tick}
        </button>
      ))}
    </div>
  );
}

// Preferences: which apps Q links to for Watch, Listen and Read. Saved on this device.
export function Services() {
  const [p, setP] = useState<ServicePrefs>(loadServices);
  const update = (next: ServicePrefs) => { setP(next); saveServices(next); };
  const toggle = (key: 'video' | 'music', id: string) =>
    update({ ...p, [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id] });

  return (
    <div className="flex flex-col gap-xl pt-sm">
      <p className="text-[var(--fg-2)]">Pick where Q sends you to watch, listen or read. Saved on this device.</p>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Streaming region</h3>
        <div className="seg"><Pick label="Streaming region" value={p.country} onChange={(country) => update({ ...p, country })} options={COUNTRIES.map((c) => ({ id: c.id, label: c.label }))} /></div>
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Watch on</h3>
        <Toggles items={VIDEO_SERVICES.map((s) => ({ id: s.id, label: s.label, on: p.video.includes(s.id), flip: () => toggle('video', s.id) }))} />
        <p className={note}>IMDb and JustWatch (every service in your region) always show.</p>
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Listen on</h3>
        <Toggles items={MUSIC_SERVICES.map((s) => ({ id: s.id, label: s.label, on: p.music.includes(s.id), flip: () => toggle('music', s.id) }))} />
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Read and borrow</h3>
        <div className={group}>
          <button role="checkbox" aria-checked={p.audible} onClick={() => update({ ...p, audible: !p.audible })} className={`${row} w-full text-left`}><span>Audible</span>{p.audible && tick}</button>
          <button role="checkbox" aria-checked={p.amazon} onClick={() => update({ ...p, amazon: !p.amazon })} className={`${row} w-full text-left ${rule}`}><span>Amazon</span>{p.amazon && tick}</button>
          <label className={`${row} ${rule}`}>
            <span className="shrink-0">Libby library</span>
            <input value={p.library} onChange={(e) => update({ ...p, library: e.target.value })} placeholder="e.g. sfpl" autoCapitalize="none" autoCorrect="off"
              aria-invalid={p.library !== '' && !validLibrary(p.library)}
              className="min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-[var(--fg-2)]" />
          </label>
        </div>
        <p className={note}>{p.library !== '' && !validLibrary(p.library)
          ? <span role="alert" className="text-[var(--fg)]">Use just the short name: letters, numbers and dashes.</span>
          : "Optional: the short name in your library's Libby web address."}</p>
      </div>
    </div>
  );
}
