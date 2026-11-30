import type { Item } from '../lib/api';
import { Check, Popover } from './Popover';

export type Facet = { value: string; label: string; n: number };

// Tags present in these items, most common first, with counts.
export function tagCounts(items: Item[]): Facet[] {
  const counts = new Map<string, number>();
  for (const i of items) for (const t of new Set(i.tags)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([value, n]) => ({ value, label: value, n }));
}

// One "Filter" dropdown holding the tab's types (or Products' topics) and the tags, all multi-select.
// Within a group any ticked value matches; a type and a tag together must both match.
export function FilterMenu({ types, typeHeading, tags, pickedTypes, pickedTags, onTypes, onTags }: {
  types: Facet[]; typeHeading: string; tags: Facet[]; pickedTypes: string[]; pickedTags: string[];
  onTypes: (v: string[]) => void; onTags: (v: string[]) => void;
}) {
  const showTypes = types.length > 1 || pickedTypes.length > 0;
  if (!showTypes && tags.length === 0) return null;
  const count = pickedTypes.length + pickedTags.length;
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const section = (heading: string, facets: Facet[], picked: string[], set: (v: string[]) => void, capitalize = false) => (
    <fieldset className="flex flex-col gap-xs">
      <legend className="mb-xs text-xs tracking-[0.1em] uppercase text-[var(--label)]">{heading}</legend>
      {facets.map((f) => (
        <Check key={f.value} checked={picked.includes(f.value)} onChange={() => set(flip(picked, f.value))}>
          <span className={capitalize ? 'capitalize' : ''}>{f.label}</span> <span className="text-[var(--fg-2)]">{f.n}</span>
        </Check>
      ))}
    </fieldset>
  );
  return (
    <Popover label="Filters" trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} aria-haspopup="true"
        className={`flex h-8 items-center gap-xs rounded-sm px-md text-sm font-medium ${count ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
        Filter{count ? ` · ${count}` : ''} <span aria-hidden="true">▾</span>
      </button>
    )}>
      {() => (
        <>
          {showTypes && section(typeHeading, types, pickedTypes, onTypes)}
          {showTypes && tags.length > 0 && <hr className="my-xs border-[var(--fg-2)] opacity-40" />}
          {tags.length > 0 && section('Tags', tags, pickedTags, onTags, true)}
          {count > 0 && (
            <button onClick={() => { onTypes([]); onTags([]); }} className="mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Clear filters</button>
          )}
        </>
      )}
    </Popover>
  );
}
