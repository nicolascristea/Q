import { useCallback, useEffect, useRef, useState } from 'react';
import { inputs, type Capture } from '../lib/api';
import { ConfirmSheet } from './edge/ConfirmSheet';
import { PendingCard } from './edge/PendingCard';

// What you've sent that Q hasn't filed yet lives on its own page, Incoming, never in the tabs.
// A thing only shows up in Places, Film & TV and the rest once Q has read it.
// Reading: sent and not read yet, however long ago. Couldn't read: failed or found nothing in the last day,
// until you remove it. Filed: read in the last day, with how many things it gave.
// While anything is reading, Q checks every few seconds (more often on Incoming) and reloads the tab when one lands.
const HIDDEN = 'q.pending.hidden';
const hidden = (): string[] => { try { return JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'); } catch { return []; } };
const hide = (id: string) => { try { localStorage.setItem(HIDDEN, JSON.stringify([...hidden(), id].slice(-100))); } catch { /* private window */ } };
const unhide = (id: string) => { try { localStorage.setItem(HIDDEN, JSON.stringify(hidden().filter((x) => x !== id))); } catch { /* private window */ } };

const DAY = 24 * 3600e3;
export const reading = (c: Capture) => c.status === 'new' || c.status === 'processing';
const failed = (c: Capture) => c.status === 'error' || c.status === 'no_items';
function shown(c: Capture, now: number) {
  if (reading(c)) return true;
  const age = now - new Date(c.processed_at ?? c.captured_at).getTime();
  if (age >= DAY) return false;
  return c.status === 'done' || (failed(c) && !hidden().includes(c.id));
}

export function usePending(active: boolean, onRead: () => void, watching = false, say?: (text: string) => void) {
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
  // Gone at once. The server takes it away for good, so it doesn't come back on another phone or browser;
  // if that fails (offline, say), the card comes back with a note, rather than hiding here and nowhere else.
  const remove = (c: Capture) => {
    hide(c.id);
    setCaptures((l) => l.filter((x) => x.id !== c.id));
    inputs.remove(c.id).catch((e: Error) => {
      if (/not found/i.test(e.message)) return; // already gone
      unhide(c.id);
      refresh();
      say?.(navigator.onLine ? "Couldn't remove it. Try again." : "You're offline. Try again when you're back.");
    });
  };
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

// In the top bar, right of Help, only while Q is reading something: a green ring the size of Help's,
// with how many are being read inside and a small dot running round it.
export function IncomingButton({ reading: n, onClick }: { reading: number; onClick: () => void }) {
  if (n === 0) return null;
  const slow = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const text = n > 99 ? '99+' : String(n);
  return (
    <button onClick={onClick} aria-label={`Incoming: ${n} being read`} title="Incoming"
      className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--label)] transition-colors duration-200 hover:bg-[var(--panel)]">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.6" />
        <text x="12" y="12" textAnchor="middle" dominantBaseline="central" fill="currentColor"
          fontSize={text.length > 2 ? 6.5 : 8.5} fontWeight="600" fontFamily="inherit">{text}</text>
        <circle cx="12" cy="2" r="1.9" fill="currentColor">
          <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur={slow ? '6s' : '1.6s'} repeatCount="indefinite" />
        </circle>
      </svg>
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
  // A card Q couldn't read opens, like any other card, to a sheet that says what happened and lets you take it away.
  const [open, setOpen] = useState<Capture | null>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open]);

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
                onRetry={c.status === 'error' ? () => onRetry(c) : undefined} onRemove={() => onRemove(c)} onOpen={() => setOpen(c)} />
            ))}
          </div>
        </section>
      )}

      {open && (
        <ConfirmSheet title={open.status === 'no_items' ? 'Nothing found' : "Couldn't read"}
          actions={[
            ...(open.status === 'error' ? [{ label: 'Try again', kind: 'secondary' as const, onClick: () => { onRetry(open); setOpen(null); } }] : []),
            { label: 'Remove from Q', kind: 'primary', onClick: () => { onRemove(open); setOpen(null); } },
            { label: 'Keep it for now', kind: 'quiet', onClick: () => setOpen(null) },
          ]}>
          {open.image_url && <img src={open.image_url} alt="" className="max-h-[40vh] w-full rounded-sm object-contain" />}
          <p>{label(open)}. {open.status === 'no_items' ? "Q couldn't find a thing to keep in this." : 'Something went wrong while reading it.'}</p>
        </ConfirmSheet>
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
