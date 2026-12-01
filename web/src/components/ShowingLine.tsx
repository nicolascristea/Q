import type { ReactNode } from 'react';
import type { Item } from '../lib/api';
import type { Sources } from '../lib/queue';
import { Check, Popover } from './Popover';
import { countOf, type TabId } from '../lib/tabs';

const STATUSES: { id: Item['status']; label: string }[] = [
  { id: 'to_do', label: 'To do' }, { id: 'done', label: 'Done' }, { id: 'dismissed', label: 'Skipped' },
];
const link = 'font-medium text-[var(--fg)] underline decoration-1 underline-offset-4 hover:decoration-2';
const menuButton = (label: string) => (open: boolean, toggle: () => void): ReactNode => (
  <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className={link}>{label}</button>
);

// "Showing 42 places to visit from your Q" / "… from 3 Qs". The count opens the status switcher
// (to do, done, skipped) and the Qs open the queue switcher. In search there is no status. Empty sources means every Q.
export function ShowingLine({ groups, sources, onSources, status, onStatus, count, tab }: {
  groups: { id: string; name: string }[]; sources: Sources; onSources: (s: Sources) => void;
  status: Item['status'] | null; onStatus: (s: Item['status']) => void; count: number; tab?: TabId | null;
}) {
  const options = [{ id: 'mine', label: 'Your Q' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
  const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
  const picked = all ? options : options.filter((o) => sources.includes(o.id));
  const from = picked.length === 0 ? 'no Qs' : picked.length > 1 ? `${picked.length} Qs` : picked[0].id === 'mine' ? 'your Q' : picked[0].label;
  function toggle(id: string) {
    const current = all ? options.map((o) => o.id) : sources;
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onSources(next.length === options.length ? [] : next);
  }
  const phrase = countOf(count, tab, status === 'done' ? 'done' : status === 'dismissed' ? 'skipped' : undefined);
  return (
    <div className="text-sm text-[var(--fg-2)]">
      Showing{' '}
      {status ? (
        <Popover label="Status" trigger={menuButton(phrase)}>
          {(close) => STATUSES.map((s) => (
            <button key={s.id} onClick={() => { onStatus(s.id); close(); }} aria-pressed={s.id === status}
              className={`rounded-sm px-sm py-xs text-left text-base ${s.id === status ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`}>
              {s.label}
            </button>
          ))}
        </Popover>
      ) : phrase}
      {' '}from{' '}
      {groups.length > 0 ? (
        <Popover label="Which Qs to show" align="right" trigger={menuButton(from)}>
          {() => (
            <>
              {options.map((o) => <Check key={o.id} checked={all || sources.includes(o.id)} onChange={() => toggle(o.id)}>{o.label}</Check>)}
              {!all && <button onClick={() => onSources([])} className="mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Show all Qs</button>}
            </>
          )}
        </Popover>
      ) : 'your Q'}
    </div>
  );
}
