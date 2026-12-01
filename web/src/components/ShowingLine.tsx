import type { ReactNode } from 'react';
import type { Sources } from '../lib/queue';
import { Popover } from './Popover';
import { countOf, type TabId } from '../lib/tabs';

const menuButton = (label: string) => (open: boolean, toggle: () => void): ReactNode => (
  <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className="inline-flex items-center gap-[3px] font-medium text-[var(--fg)]">
    {label}<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  </button>
);

// "Showing 42 places to visit from your Q" / "… from 3 Qs". The Qs open a picker where every Q starts ticked
// (a blended list) and you untick the ones to hide. Empty sources means every Q; ['-'] means none.
export function ShowingLine({ groups, sources, onSources, count, tab }: {
  groups: { id: string; name: string }[]; sources: Sources; onSources: (s: Sources) => void;
  count: number; tab?: TabId | null;
}) {
  const options = [{ id: 'mine', label: 'Your Q' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
  const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
  const picked = all ? options : options.filter((o) => sources.includes(o.id));
  const from = picked.length === 0 ? 'no Qs' : picked.length > 1 ? `${picked.length} Qs` : picked[0].id === 'mine' ? 'your Q' : picked[0].label;
  const phrase = countOf(count, tab);
  return (
    <div className="text-sm text-[var(--fg-2)]">
      Showing{' '}
      {phrase}
      {' '}from{' '}
      {groups.length > 0 ? (
        <Popover label="Which Qs to show" align="right" trigger={menuButton(from)}>
          {() => (
            <>
              {options.map((o) => {
                // Every Q starts ticked (a blended list); untick the ones you don't want to see.
                const on = all || sources.includes(o.id);
                const flip = () => {
                  const cur = all ? options.map((x) => x.id) : sources.filter((x) => x !== '-');
                  const next = on ? cur.filter((x) => x !== o.id) : [...cur, o.id];
                  onSources(next.length === options.length ? [] : next.length === 0 ? ['-'] : next);
                };
                return (
                  <button key={o.id} onClick={flip} aria-pressed={on}
                    className="flex h-11 min-w-[220px] items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]">
                    {o.label}
                    {on && <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  </button>
                );
              })}
            </>
          )}
        </Popover>
      ) : 'your Q'}
    </div>
  );
}
