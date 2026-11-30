import type { Item } from '../lib/api';
import type { Sources } from '../lib/queue';
import { Check, Popover } from './Popover';

const STATUSES: { id: Item['status']; label: string }[] = [
  { id: 'to_do', label: 'to do' }, { id: 'done', label: 'done' }, { id: 'dismissed', label: 'skipped or deleted' },
];
const link = 'font-medium text-[var(--fg)] underline decoration-1 underline-offset-4 hover:decoration-2';

// "Showing everything to do": "everything" opens the queue switcher, "to do" the status switcher.
// Empty sources means every queue.
export function ShowingLine({ groups, sources, onSources, status, onStatus, count }: {
  groups: { id: string; name: string }[]; sources: Sources; onSources: (s: Sources) => void;
  status: Item['status'] | null; onStatus: (s: Item['status']) => void; count: number;
}) {
  const options = [{ id: 'mine', label: 'My queue' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
  const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
  const picked = all ? 'everything' : options.filter((o) => sources.includes(o.id)).map((o) => o.label).join(', ') || 'nothing';
  function toggle(id: string) {
    const current = all ? options.map((o) => o.id) : sources;
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onSources(next.length === options.length ? [] : next);
  }
  const statusLabel = STATUSES.find((s) => s.id === status)?.label;
  return (
    <div className="text-sm text-[var(--fg-2)]">
      Showing{' '}
      {groups.length > 0 ? (
        <Popover label="Queues to show" trigger={(open, t) => (
          <button onClick={t} aria-expanded={open} aria-haspopup="true" className={link}>{picked}</button>
        )}>
          {() => (
            <>
              {options.map((o) => <Check key={o.id} checked={all || sources.includes(o.id)} onChange={() => toggle(o.id)}>{o.label}</Check>)}
              {!all && <button onClick={() => onSources([])} className="mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Show everything</button>}
            </>
          )}
        </Popover>
      ) : <span className="font-medium text-[var(--fg)]">everything</span>}
      {status && statusLabel && (
        <>
          {' '}
          <Popover label="Status" trigger={(open, t) => (
            <button onClick={t} aria-expanded={open} aria-haspopup="true" className={link}>{statusLabel}</button>
          )}>
            {(close) => STATUSES.map((s) => (
              <button key={s.id} onClick={() => { onStatus(s.id); close(); }} aria-pressed={s.id === status}
                className={`rounded-sm px-sm py-xs text-left text-base first-letter:uppercase ${s.id === status ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`}>
                {s.label}
              </button>
            ))}
          </Popover>
        </>
      )}
      <span className="ml-sm">· {count}</span>
    </div>
  );
}
