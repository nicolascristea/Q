import { useRef } from 'react';
import { Popover } from './Popover';

export type Facet = { value: string; label: string; n: number };

// Every tab has one "Filter" dropdown, even an empty one, holding the tab's types (or, in Products, Apps and Tips, their topics), multi-select: any ticked value matches.
// Types come from the daily run and sit under the item's kind, so they read the same across every pile.
// Tags stay on the cards and in search, but no longer have their own filter section.
export function FilterMenu({ types, heading, plural: pluralName, picked, onChange }: {
  types: Facet[]; heading: string; plural?: string; picked: string[]; onChange: (v: string[]) => void;
}) {
  // Nothing picked means every type is on. Unticking one from "all" keeps the rest; ['-'] means none.
  const all = picked.length === 0;
  const isOn = (v: string) => all || picked.includes(v);
  const flip = (v: string) => {
    const current = all ? types.map((t) => t.value) : picked.filter((x) => x !== '-');
    const next = current.includes(v) ? current.filter((x) => x !== v) : [...current, v];
    onChange(next.length === types.length ? [] : next.length === 0 ? ['-'] : next);
  };
  // Long-press a type to show only that one, whether it was on or off. The tap that ends the press is ignored.
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const press = (v: string) => { held.current = false; timer.current = window.setTimeout(() => { held.current = true; navigator.vibrate?.(10); onChange(types.length === 1 ? [] : [v]); }, 450); };
  const release = () => window.clearTimeout(timer.current);
  const plural = pluralName ?? (heading === 'Topic' ? 'topics' : 'types');
  const shown = picked.filter((x) => x !== '-');
  return (
    <Popover label="Filters" trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} aria-haspopup="true"
        className="flex h-11 items-center gap-xs px-lg text-sm font-medium">
        {all ? `All ${plural}` : shown.length === 0 ? `No ${plural}` : shown.length === 1 ? (types.find((t) => t.value === shown[0])?.label ?? shown[0]) : `${shown.length} ${plural}`}
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
    )}>
      {() => (
        <div className="flex flex-col">
          <button onClick={() => onChange(all ? ['-'] : [])} aria-pressed={all}
            className="flex h-11 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base font-medium hover:bg-[var(--panel)]">
            {`All ${plural}`}
            {all && <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          </button>
          <span className="divider" aria-hidden="true" />
          {types.map((f) => {
            const on = isOn(f.value);
            return (
              <button key={f.value} aria-pressed={on}
                onClick={() => { if (held.current) { held.current = false; return; } flip(f.value); }}
                onPointerDown={() => press(f.value)} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
                onContextMenu={(e) => e.preventDefault()}
                className="flex h-11 min-w-[220px] select-none [-webkit-touch-callout:none] items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]">
                <span className="flex items-baseline gap-sm">{f.label}<span className="text-sm text-[var(--fg-2)]">{f.n}</span></span>
                {on && <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
            );
          })}
          {types.length === 0 && <p className="px-md pb-xs pt-sm text-sm text-[var(--fg-2)]">Nothing here yet. Types show up as things land in this tab.</p>}
          {types.length > 1 && <p className="px-md pb-xs pt-sm text-sm text-[var(--fg-2)]">Press and hold a {heading.toLowerCase()} to show only that one.</p>}
        </div>
      )}
    </Popover>
  );
}
