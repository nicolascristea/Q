import { useCallback, useEffect, useRef, useState } from 'react';
import { inputs, type Capture } from '../lib/api';
import { PendingCard } from './edge/PendingCard';
import { LogoSpinner } from './Logo';

// What you've sent that Q hasn't filed yet lives on its own page, Incoming, never in the tabs.
// A thing only shows up in Places, Film & TV and the rest once Q has read it.
// Reading: sent and not read yet, however long ago. Couldn't read: failed or found nothing in the last day,
// until you remove it. Filed: read in the last day, with how many things it gave.
// While anything is reading, Q checks every few seconds (more often on Incoming) and reloads the tab when one lands.
const HIDDEN = 'q.pending.hidden';
const hidden = (): string[] => { try { return JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'); } catch { return []; } };
const hide = (id: string) => { try { localStorage.setItem(HIDDEN, JSON.stringify([...hidden(), id].slice(-100))); } catch { /* private window */ } };

const DAY = 24 * 3600e3;
export const reading = (c: Capture) => c.status === 'new' || c.status === 'processing';
const failed = (c: Capture) => c.status === 'error' || c.status === 'no_items';
function shown(c: Capture, now: number) {
  if (reading(c)) return true;
  const age = now - new Date(c.processed_at ?? c.captured_at).getTime();
  if (age >= DAY) return false;
  return c.status === 'done' || (failed(c) && !hidden().includes(c.id));
}

export function usePending(active: boolean, onRead: () => void, watching = false) {
  const [captures, setCaptures] = useState<Capture[]>([]);
  const waiting = useRef(0);
  const refresh = useCallback(() => {
    if (!active || !navigator.onLine) return;
    inputs.recent().then((r) => {
      const now = Date.now();
      const list = r.captures.filter((c) => shown(c, now));
      const n = list.filter(reading).length;
      if (n < waiting.current) onRead();
      waiting.current = n;
      setCaptures(list);
    }).catch(() => {});
  }, [active, onRead]);
  useEffect(() => { refresh(); }, [refresh]);
  const anyReading = captures.some(reading);
  useEffect(() => {
    if (!anyReading) return;
    const h = setInterval(refresh, watching ? 5000 : 20000);
    return () => clearInterval(h);
  }, [anyReading, refresh, watching]);
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [refresh]);

  const retry = (c: Capture) => inputs.retry(c.id).then(refresh).catch(() => {});
  const remove = (c: Capture) => { hide(c.id); setCaptures((l) => l.filter((x) => x.id !== c.id)); inputs.remove(c.id).catch(() => {}); };
  const counts = { reading: captures.filter(reading).length, failed: captures.filter(failed).length };
  return { captures, counts, refresh, retry, remove };
}

// A link reads better as its site and path than as the whole URL.
function label(c: Capture) {
  const text = c.note ?? c.ig_post_url;
  if (!text) return 'Screenshot';
  try { const u = new URL(text.trim()); return `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`; } catch { return text; }
}

const clock = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return today ? t : `${d.toLocaleDateString([], { weekday: 'short' })} ${t}`;
};

// In the top bar, next to Shared Qs, only while there's something to see: the turning Q and how many are reading,
// or a dot when the only thing left is something Q couldn't read.
export function IncomingButton({ reading: n, failed: f, onClick }: { reading: number; failed: number; onClick: () => void }) {
  if (n === 0 && f === 0) return null;
  const what = n ? `Incoming: ${n} being read` : `Incoming: ${f} couldn't be read`;
  return (
    <button onClick={onClick} aria-label={what} title={what}
      className="flex h-10 items-center gap-[6px] rounded-full px-sm transition-colors duration-200 hover:bg-[var(--panel)]">
      {n > 0
        ? <><LogoSpinner size={24} label="" className="text-[var(--label)]" /><span className="text-sm font-medium tabular-nums">{n}</span></>
        : <span className="relative flex h-6 w-6 items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 13.5l2.6-7.2A2 2 0 0 1 8 5h8a2 2 0 0 1 1.9 1.3l2.6 7.2V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z" />
              <path d="M3.5 13.5H8l1.5 2.5h5l1.5-2.5h4.5" />
            </svg>
            <span className="absolute -top-[1px] -right-[1px] h-[9px] w-[9px] rounded-full bg-[var(--label)] ring-2 ring-[var(--ground)]" />
          </span>}
    </button>
  );
}

const sectionHead = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
const cardGrid = 'grid grid-cols-2 gap-md tablet:grid-cols-4 desktop:grid-cols-6';

// The Incoming page: what's being read, what Q couldn't read, and what it filed today.
export function Incoming({ captures, onRetry, onRemove }: {
  captures: Capture[]; onRetry: (c: Capture) => void; onRemove: (c: Capture) => void;
}) {
  const now = Date.now();
  const busy = captures.filter(reading).sort((a, b) => a.captured_at.localeCompare(b.captured_at));
  const stuck = captures.filter(failed);
  const filed = captures.filter((c) => c.status === 'done');
  // Nothing read for half an hour or more: say so, rather than spin forever without a word.
  const oldest = busy[0] ? now - new Date(busy[0].captured_at).getTime() : 0;
  const slow = oldest > 30 * 60e3;

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-col gap-xs">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Incoming</h2>
        <p className="max-w-[560px] text-[var(--fg-2)]">What you've sent, while Q reads it. Each thing moves to its tab once it's filed.</p>
      </div>

      {captures.length === 0 && (
        <p className="rounded-[24px] bg-[var(--panel)] px-lg py-xl text-center text-[var(--fg-2)]">Nothing incoming. Links and screenshots you send wait here while Q reads them.</p>
      )}

      {busy.length > 0 && (
        <section className="flex flex-col gap-md" aria-label="Being read">
          <h3 className={sectionHead}>Reading · {busy.length}</h3>
          {slow && (
            <p className="rounded-[18px] bg-[var(--panel)] px-lg py-md text-sm leading-relaxed">
              Q has been reading the oldest of these since {clock(busy[0].captured_at)}. They're safe, and they'll be filed as soon as Q's reader catches up.
            </p>
          )}
          <div className={cardGrid}>
            {busy.map((c) => (
              <PendingCard key={c.id} tab="content" source={label(c)} image={c.image_url} state="reading" note={`Sent ${clock(c.captured_at)}`} />
            ))}
          </div>
        </section>
      )}

      {stuck.length > 0 && (
        <section className="flex flex-col gap-md" aria-label="Couldn't read">
          <h3 className={sectionHead}>Couldn't read · {stuck.length}</h3>
          <div className={cardGrid}>
            {stuck.map((c) => (
              <PendingCard key={c.id} tab="content" source={label(c)} image={c.image_url}
                state={c.status === 'no_items' ? 'nothing' : 'failed'}
                note={c.status === 'no_items' ? "Q couldn't find a thing to keep in this." : 'Something went wrong while reading it.'}
                onRetry={c.status === 'error' ? () => onRetry(c) : undefined} onRemove={() => onRemove(c)} />
            ))}
          </div>
        </section>
      )}

      {filed.length > 0 && (
        <section className="flex flex-col gap-md" aria-label="Filed today">
          <h3 className={sectionHead}>Filed · {filed.length}</h3>
          <ul className="flex flex-col overflow-hidden rounded-[24px] bg-[var(--panel)]">
            {filed.map((c, i) => (
              <li key={c.id} className={`flex min-h-[64px] items-center gap-md px-lg py-sm ${i ? 'border-t border-[color-mix(in_srgb,var(--fg-2)_22%,transparent)]' : ''}`}>
                {c.image_url
                  ? <img src={c.image_url} alt="" className="h-11 w-11 shrink-0 rounded-sm object-cover" />
                  : <span className="h-11 w-11 shrink-0 rounded-sm bg-[color-mix(in_srgb,var(--fg-2)_18%,transparent)]" aria-hidden="true" />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{label(c)}</span>
                  <span className="text-sm text-[var(--fg-2)]">{c.items === 1 ? '1 thing filed' : `${c.items} things filed`} · {clock(c.processed_at ?? c.captured_at)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
