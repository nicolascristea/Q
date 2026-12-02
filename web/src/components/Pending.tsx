import { useCallback, useEffect, useRef, useState } from 'react';
import { inputs, type Capture } from '../lib/api';
import { PendingCard } from './edge/PendingCard';

// What you just added, at the front of the list until Q has read it, so a link or screenshot never seems to vanish.
// Reading: added in the last two hours and not read yet. Failed: couldn't read, or found nothing, in the last day,
// until you remove it. While anything is reading, Q checks every few seconds and reloads the list when it lands.
const HIDDEN = 'q.pending.hidden';
const hidden = (): string[] => { try { return JSON.parse(localStorage.getItem(HIDDEN) ?? '[]'); } catch { return []; } };
const hide = (id: string) => { try { localStorage.setItem(HIDDEN, JSON.stringify([...hidden(), id].slice(-100))); } catch { /* private window */ } };

const reading = (c: Capture) => c.status === 'new' || c.status === 'processing';
function shown(c: Capture, now: number) {
  const age = now - new Date(c.captured_at).getTime();
  if (reading(c)) return age < 2 * 3600e3;
  return (c.status === 'error' || c.status === 'no_items') && age < 24 * 3600e3 && !hidden().includes(c.id);
}

export function usePending(active: boolean, onRead: () => void) {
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
  const remove = (c: Capture) => { hide(c.id); setCaptures((l) => l.filter((x) => x.id !== c.id)); inputs.remove(c.id).catch(() => {}); };
  return { captures, refresh, retry, remove };
}

// A link reads better as its site and path than as the whole URL.
function label(c: Capture) {
  const text = c.note ?? c.ig_post_url;
  if (!text) return 'Screenshot';
  try { const u = new URL(text.trim()); return `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`; } catch { return text; }
}

export function PendingCards({ tab, captures, onRetry, onRemove }: {
  tab: string; captures: Capture[]; onRetry: (c: Capture) => void; onRemove: (c: Capture) => void;
}) {
  return (
    <>
      {captures.map((c) => (
        <PendingCard key={c.id} tab={tab} source={label(c)} image={c.image_url}
          state={reading(c) ? 'reading' : c.status === 'no_items' ? 'nothing' : 'failed'}
          note={c.status === 'no_items' ? "Q couldn't find a thing to keep in this." : c.status === 'error' ? 'Something went wrong while reading it.' : undefined}
          onRetry={c.status === 'error' ? () => onRetry(c) : undefined} onRemove={() => onRemove(c)} />
      ))}
    </>
  );
}
