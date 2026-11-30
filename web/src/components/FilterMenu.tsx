import { Check, Popover } from './Popover';

export type Facet = { value: string; label: string; n: number };

// One "Filter" dropdown holding the tab's types (or Products' topics), multi-select: any ticked value matches.
// Types come from the daily run and sit under the item's kind, so they read the same across every pile.
// Tags stay on the cards and in search, but no longer have their own filter section.
export function FilterMenu({ types, heading, picked, onChange }: {
  types: Facet[]; heading: string; picked: string[]; onChange: (v: string[]) => void;
}) {
  if (types.length <= 1 && picked.length === 0) return null;
  const flip = (v: string) => onChange(picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v]);
  return (
    <Popover label="Filters" trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} aria-haspopup="true"
        className={`flex h-8 items-center gap-xs rounded-sm px-md text-sm font-medium ${picked.length ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
        Filter{picked.length ? ` · ${picked.length}` : ''} <span aria-hidden="true">▾</span>
      </button>
    )}>
      {() => (
        <>
          <fieldset className="flex flex-col gap-xs">
            <legend className="mb-xs text-xs tracking-[0.1em] uppercase text-[var(--label)]">{heading}</legend>
            {types.map((f) => (
              <Check key={f.value} checked={picked.includes(f.value)} onChange={() => flip(f.value)}>
                {f.label} <span className="text-[var(--fg-2)]">{f.n}</span>
              </Check>
            ))}
          </fieldset>
          {picked.length > 0 && (
            <button onClick={() => onChange([])} className="mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Clear filters</button>
          )}
        </>
      )}
    </Popover>
  );
}
