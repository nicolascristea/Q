import { useEffect, useRef, useState } from 'react';
import { SORTS, type Sort, type Sources } from '../lib/queue';

type Option = { id: string; label: string };

// "Showing: Mine, Family ▾" multi-select, plus a sort menu. Empty selection means every queue.
export function QueueControls({ groups, sources, sort, onSources, onSort }: {
  groups: { id: string; name: string }[]; sources: Sources; sort: Sort;
  onSources: (s: Sources) => void; onSort: (s: Sort) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const options: Option[] = [{ id: 'mine', label: 'My queue' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
  const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
  const picked = all ? 'Everything' : options.filter((o) => sources.includes(o.id)).map((o) => o.label).join(', ') || 'Nothing';

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  function toggle(id: string) {
    const current = all ? options.map((o) => o.id) : sources;
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onSources(next.length === options.length ? [] : next);
  }

  return (
    <div className="flex flex-wrap items-center gap-sm">
      {groups.length > 0 && (
        <div ref={box} className="relative">
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="true" aria-label="Queues to show"
            className="flex h-8 max-w-[260px] items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">
            <span className="hidden text-[var(--fg-2)] tablet:inline">Showing</span>
            <span className="truncate font-medium">{picked}</span>
            <span aria-hidden="true">▾</span>
          </button>
          {open && (
            <fieldset className="absolute left-0 z-10 mt-xs flex min-w-[220px] flex-col gap-xs rounded-sm bg-[var(--ground)] p-md shadow-[10px_10px_30px_0px_rgba(0,0,0,0.25)] ring-1 ring-[var(--fg-2)]">
              <legend className="sr-only">Queues to show</legend>
              {options.map((o) => (
                <label key={o.id} className="flex cursor-pointer items-center gap-sm py-[2px]">
                  <input type="checkbox" checked={all || sources.includes(o.id)} onChange={() => toggle(o.id)} className="h-4 w-4 accent-[var(--fg)]" />
                  {o.label}
                </label>
              ))}
              {!all && <button onClick={() => onSources([])} className="mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Show everything</button>}
            </fieldset>
          )}
        </div>
      )}
      <label className="flex h-8 items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">
        <span className="text-[var(--fg-2)]">Sort</span>
        <select value={sort} onChange={(e) => onSort(e.target.value as Sort)} className="bg-transparent font-medium outline-none">
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
    </div>
  );
}
