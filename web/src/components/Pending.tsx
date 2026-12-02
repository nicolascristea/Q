import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmSheet } from './edge/ConfirmSheet';
import { inputs, type Capture } from '../lib/api';
import { PendingCard } from './edge/PendingCard';

// What you just added, at the front of the list until Q has read it, so a link or screenshot never seems to vanish.
// Reading: added in the last two hours and not read yet. Failed: couldn't read, or found nothing, in the last day,
// until you remove it. While anything is reading, Q checks every few seconds and reloads the list when it lands.
const HIDDEN = 'q.pending.hidden';
const hidden = (): string[] => { try { return JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'); } catch { return []; } };
const hide = (id: string) => { try { localStorage.setItem(HIDDEN, JSON.stringify([...hidden(), id].slice(-100))); } catch { /* private window */ } };
const unhide = (id: string) => { try { localStorage.setItem(HIDDEN, JSON.stringify(hidden().filter((x) => x !== id))); } catch { /* private window */ } };

const reading = (c: Capture) => c.status === 'new' || c.status === 'processing';
function shown(c: Capture, now: number) {
  const age = now - new Date(c.captured_at).getTime();
  if (reading(c)) return age < 2 * 3600e3;
  return (c.status === 'error' || c.status === 'no_items') && age < 24 * 3600e3 && !hidden().includes(c.id);
}

export function usePending(active: boolean, onRead: () => void, say?: (text: string) => void) {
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
    const h = setInterval(refresh, 5000);
    return () => clearInterval(h);
  }, [anyReading, refresh]);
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
  return { captures, refresh, retry, remove };
}

// A link reads better as its site and path than as the whole URL.
function label(c: Capture) {
  const text = c.note ?? c.ig_post_url;
  if (!text) return 'Screenshot';
  try { const u = new URL(text.trim()); return `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`; } catch { return text; }
}

const noteOf = (c: Capture) =>
  c.status === 'no_items' ? "Q couldn't find a thing to keep in this." : c.status === 'error' ? 'Something went wrong while reading it.' : undefined;

export function PendingCards({ tab, captures, onRetry, onRemove }: {
  tab: string; captures: Capture[]; onRetry: (c: Capture) => void; onRemove: (c: Capture) => void;
}) {
  const [open, setOpen] = useState<Capture | null>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open]);
  return (
    <>
      {captures.map((c) => (
        <PendingCard key={c.id} tab={tab} source={label(c)} image={c.image_url}
          state={reading(c) ? 'reading' : c.status === 'no_items' ? 'nothing' : 'failed'} note={noteOf(c)}
          onRetry={c.status === 'error' ? () => onRetry(c) : undefined} onRemove={() => onRemove(c)}
          onOpen={reading(c) ? undefined : () => setOpen(c)} />
      ))}
      {open && (
        <ConfirmSheet title={open.status === 'no_items' ? 'Nothing found' : "Couldn't read"}
          actions={[
            ...(open.status === 'error' ? [{ label: 'Try again', kind: 'secondary' as const, onClick: () => { onRetry(open); setOpen(null); } }] : []),
            { label: 'Remove from Q', kind: 'primary', onClick: () => { onRemove(open); setOpen(null); } },
            { label: 'Keep it for now', kind: 'quiet', onClick: () => setOpen(null) },
          ]}>
          {open.image_url && <img src={open.image_url} alt="" className="max-h-[40vh] w-full rounded-sm object-contain" />}
          <p>{label(open)}. {noteOf(open)}</p>
        </ConfirmSheet>
      )}
    </>
  );
}
