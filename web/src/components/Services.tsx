import { useState } from 'react';
import { COUNTRIES, MUSIC_SERVICES, VIDEO_SERVICES, loadServices, saveServices, validLibrary, type ServicePrefs } from '../lib/services';

// "My services": which apps Q links to for Watch, Listen and Read. Saved on this device.
export function Services() {
  const [p, setP] = useState<ServicePrefs>(loadServices);
  const update = (next: ServicePrefs) => { setP(next); saveServices(next); };
  const toggle = (key: 'video' | 'music', id: string) =>
    update({ ...p, [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id] });
  const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
  const box = 'h-4 w-4 accent-[var(--fg)]';

  return (
    <section className="flex max-w-[450px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">My services</h2>
      <p className="text-[var(--fg-2)]">Pick where Q should send you to watch, listen or read. Saved on this device.</p>

      <label className="flex flex-col gap-sm">
        <span className={label}>Streaming region</span>
        <select value={p.country} onChange={(e) => update({ ...p, country: e.target.value })}
          className="h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none">
          {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>

      <fieldset className="flex flex-col gap-xs">
        <legend className={`${label} mb-sm`}>Watch on</legend>
        {VIDEO_SERVICES.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center gap-sm py-[2px]">
            <input type="checkbox" checked={p.video.includes(s.id)} onChange={() => toggle('video', s.id)} className={box} />{s.label}
          </label>
        ))}
        <p className="text-sm text-[var(--fg-2)]">IMDb and JustWatch (every service in your region) always show.</p>
      </fieldset>

      <fieldset className="flex flex-col gap-xs">
        <legend className={`${label} mb-sm`}>Listen on</legend>
        {MUSIC_SERVICES.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center gap-sm py-[2px]">
            <input type="checkbox" checked={p.music.includes(s.id)} onChange={() => toggle('music', s.id)} className={box} />{s.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-sm">
        <legend className={`${label} mb-sm`}>Read and borrow</legend>
        <label className="flex cursor-pointer items-center gap-sm"><input type="checkbox" checked={p.audible} onChange={() => update({ ...p, audible: !p.audible })} className={box} />Audible</label>
        <label className="flex cursor-pointer items-center gap-sm"><input type="checkbox" checked={p.amazon} onChange={() => update({ ...p, amazon: !p.amazon })} className={box} />Amazon</label>
        <label htmlFor="library" className="mt-xs text-sm text-[var(--fg-2)]">Libby library key, the short name in your library's Libby web address (optional)</label>
        <input id="library" value={p.library} onChange={(e) => update({ ...p, library: e.target.value })} placeholder="e.g. sfpl" autoCapitalize="none" autoCorrect="off"
          aria-invalid={p.library !== '' && !validLibrary(p.library)}
          className="h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />
        {p.library !== '' && !validLibrary(p.library) && <p role="alert" className="text-sm">Use just the short name: letters, numbers and dashes.</p>}
      </fieldset>
    </section>
  );
}
