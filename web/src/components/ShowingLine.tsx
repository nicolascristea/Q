import type { ReactNode } from 'react';
import type { Item } from '../lib/api';
import type { Sources } from '../lib/queue';
import { Check, Popover } from './Popover';

const STATUSES: { id: Item['status']; label: string }[] = [
  { id: 'to_do', label: 'To Do' }, { id: 'done', label: 'Done' }, { id: 'dismissed', label: 'Skipped' },
];
const link = 'font-medium text-[var(--fg)] underline decoration-1 underline-offset-4 hover:decoration-2';
const menuButton = (label: string) => (open: boolean, toggle: () => void): ReactNode => (
  <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className={link}>{label}</button>
);

// "Showing the To Do queue for Everyone": "To Do" opens the status switcher, "Everyone" the queue switcher.
// In search there is no status, so it reads "Showing results for Everyone". Empty sources means every queue.
export function ShowingLine({ groups, sources, onSources, status, onStatus, count }: {
  groups: { id: string; name: string }[]; sources: Sources; onSources: (s: Sources) => void;
  status: Item['status'] | null; onStatus: (s: Item['status']) => void; count: number;
}) {
  const options = [{ id: 'mine', label: 'My queue', short: 'Me' }, ...groups.map((g) => ({ id: g.id, label: g.name, short: g.name }))];
  const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
  const who = all ? 'Everyone' : options.filter((o) => sources.includes(o.id)).map((o) => o.short).join(', ') || 'nobody';
  function toggle(id: string) {
    const current = all ? options.map((o) => o.id) : sources;
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onSources(next.length === options.length ? [] : next);
  }
  const statusLabel = STATUSES.find((s) => s.id === status)?.label;
  return (
    <div className="text-sm text-[var(--fg-2)]">
      Showing{' '}
      {status && statusLabel ? (
        <>
          the{' '}
          <Popover label="Status" trigger={menuButton(statusLabel)}>
            {(close) => STATUSES.map((s) => (
              <button key={s.id} onClick={() => { onStatus(s.id); close(); }} aria-pressed={s.id === status}
                className={`rounded-sm px-sm py-xs text-left text-base ${s.id === status ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`}>
                {s.label}
              </button>
            ))}
          </Popover>{' '}
          queue
        </>
      ) : 'results'}
      {' '}for{' '}
      {groups.length > 0 ? (
        <Popover label="Queues to show" align="right" trigger={menuButton(who)}>
          {() => (
            <>
              {options.map((o) => <Check key={o.id} checked={all || sources.includes(o.id)} onChange={() => toggle(o.id)}>{o.label}</Check>)}
              {!all && <button onClick={() => onSources([])} className="mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Show everyone</button>}
            </>
          )}
        </Popover>
      ) : <span className="font-medium text-[var(--fg)]">Me</span>}
      <span className="ml-xs whitespace-nowrap">· {count}</span>
    </div>
  );
}
