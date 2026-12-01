import { useEffect, useRef, useState } from 'react';
import { QMark } from './Logo';
import { inputs, type Backlog, type Capture } from '../lib/api';
import { hold } from '../lib/offline';
import { BACKLOG_MAX, startBacklog, useBacklogSend } from '../lib/backlog';

// Things shared from another app arrive via the service worker, which parks them in a cache (see public/sw.js).
async function takeShared(): Promise<{ files: File[]; text: string } | null> {
  if (!('caches' in window)) return null;
  const cache = await caches.open('q-share');
  const metaRes = await cache.match('/shared/meta');
  if (!metaRes) return null;
  const meta = await metaRes.json();
  const files: File[] = [];
  for (let i = 0; i < meta.count; i++) {
    const r = await cache.match(`/shared/${i}`);
    if (!r) continue;
    const blob = await r.blob();
    files.push(new File([blob], decodeURIComponent(r.headers.get('x-name') ?? `shared-${i}`), { type: blob.type }));
  }
  for (const key of await cache.keys()) await cache.delete(key);
  return { files, text: [meta.url, meta.text, meta.title].filter(Boolean).join(' ') };
}

const STATUS: Record<Capture['status'], string> = {
  new: 'Waiting', processing: 'Reading', done: 'In your Q', no_items: 'Nothing found', error: "Couldn't read",
};

// Tapping + grows the light blob into this sheet. The sheet is the blob's colour, clipped to a circle
// sitting exactly on the + and opened outward, so the button itself seems to swell into the page.
export function AddSheet({ origin, fromShare, onClose }: { origin: { x: number; y: number }; fromShare?: boolean; onClose: () => void }) {
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [noting, setNoting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [recent, setRecent] = useState<Capture[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const backlogPicker = useRef<HTMLInputElement>(null);
  const [backlog, setBacklog] = useState<Backlog | null>(null);
  const sendingBacklog = useBacklogSend().phase;
  const load = () => {
    inputs.recent().then((r) => { setRecent(r.captures); setLeft(r.remaining_today); }).catch(() => {});
    inputs.backlog().then(setBacklog).catch(() => {});
  };
  // "Your backlog" stays in Add until the one-time allowance is used, and hides while one is on its way.
  const backlogRoom = backlog && backlog.left !== 0 && backlog.waiting === 0 && !['preparing', 'sending', 'paused'].includes(sendingBacklog)
    ? Math.min(backlog.left ?? BACKLOG_MAX, BACKLOG_MAX) : 0;
  useEffect(() => { load(); }, []);
  // Something shared from another app (Android share sheet) arrives here with its files and link filled in.
  useEffect(() => {
    if (!fromShare) return;
    takeShared().then((s) => { if (!s) return; setFiles(s.files); setLink(s.text); history.replaceState(history.state, '', `/${location.hash}`); });
  }, [fromShare]);
  const close = () => { setClosing(true); setTimeout(onClose, 380); };

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    if (!link.trim() && files.length === 0) { setMsg({ text: 'Paste a link or choose a screenshot.', ok: false }); return; }
    // Offline, a link (not a screenshot) waits on this phone and goes when it's back online.
    if (!navigator.onLine && link.trim() && files.length === 0) {
      hold({ link: link.trim(), note: note.trim(), at: Date.now() });
      setMsg({ ok: true, text: "You're offline. It's saved on this phone and goes to your Q when you're back." });
      setLink(''); setNote(''); setNoting(false);
      return;
    }
    setBusy(true); setMsg(null);
    const form = new FormData();
    if (link.trim()) form.set('text', link.trim());
    if (note.trim() && files.length <= 1) form.set('note', note.trim());
    files.forEach((f) => form.append('file', f));
    try {
      const r = await inputs.add(form);
      const dupes = r.results.filter((x) => x.status === 'already_caught').length;
      const problems = r.results.filter((x) => x.error).map((x) => x.error);
      setMsg({ ok: r.queued > 0 || dupes > 0, text: [
        r.queued ? `Added. ${r.queued === 1 ? "It'll" : "They'll"} be in your Q in a few minutes.` : '',
        dupes ? `${dupes === 1 ? 'That was' : `${dupes} were`} already in Q, so ${dupes === 1 ? "it's" : "they're"} in your Q now.` : '',
        ...problems,
      ].filter(Boolean).join(' ') });
      setLink(''); setNote(''); setNoting(false); setFiles([]);
      if (picker.current) picker.current.value = '';
      load();
    } catch (err) { setMsg({ ok: false, text: navigator.onLine ? (err as Error).message : files.length ? "You're offline. Screenshots need a connection, so try again when you're back." : "You're offline. Your link is still here, so try again when you're back." }); }
    finally { setBusy(false); }
  }

  const ink = 'text-[var(--ground)]';
  const soft = 'bg-[color-mix(in_srgb,var(--ground)_9%,transparent)]';
  return (
    <div className={`add-sheet fixed inset-0 z-40 ${closing ? 'closing' : ''}`} style={{ ['--ox' as string]: `${origin.x}px`, ['--oy' as string]: `${origin.y}px` }}>
      <button aria-label="Close" onClick={close} className="add-scrim absolute inset-0 bg-black/40" />
      <div role="dialog" aria-label="Add to your Q" className={`add-body absolute inset-x-0 bottom-0 top-[56px] flex flex-col overflow-y-auto rounded-t-[32px] bg-[var(--fg)] ${ink}`}>
        <div className="add-content mx-auto flex w-full max-w-[560px] flex-col gap-lg px-lg pt-md pb-[max(env(safe-area-inset-bottom),28px)]">
          <div className="flex items-center justify-between">
            <span className="mx-auto h-[5px] w-10 rounded-full bg-[var(--ground)] opacity-20" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between">
            <h2 className="text-[34px] leading-tight font-light tracking-[-1px]">Add to your <QMark weight="light" /></h2>
            <button onClick={close} aria-label="Close" className={`flex h-11 w-11 items-center justify-center rounded-full ${soft}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </button>
          </div>

          {left === 0 && (
            <p role="status" className="rounded-[20px] bg-[var(--ground)] px-lg py-md text-[var(--fg)]">
              You've added 30 things today, the daily limit. Come back tomorrow and add more.
            </p>
          )}
          <fieldset disabled={left === 0} className="flex flex-col gap-lg disabled:opacity-40">
          {/* The same field shape as search: a pill with → on the right. */}
          <form onSubmit={send} className={`flex h-16 items-center gap-xs rounded-full p-[6px] pl-lg ${soft}`}>
            <input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" aria-label="Link" placeholder="Paste a link"
              className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[var(--ground)] placeholder:opacity-55" />
            <button aria-label="Add link" disabled={busy} className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--ground)] text-[var(--fg)]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </form>

          <div className={`flex flex-col rounded-[28px] ${soft}`}>
          <button onClick={() => picker.current?.click()} className="flex items-center gap-md rounded-[28px] p-md text-left">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--ground)] text-[var(--fg)]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-9 9" /></svg>
            </span>
            <span className="flex flex-col">
              <span className="text-lg font-medium">Screenshots</span>
              <span className="text-sm opacity-70">Posts, lists, menus. Up to 20 at once.</span>
            </span>
          </button>
          {backlogRoom > 0 && <>
            <span className="mx-md border-t border-[color-mix(in_srgb,var(--ground)_14%,transparent)]" aria-hidden="true" />
            <button onClick={() => backlogPicker.current?.click()} className="flex items-center gap-md rounded-[28px] p-md text-left">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full ring-2 ring-[var(--ground)]">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="6" y="6" width="14" height="14" rx="2.5" /><path d="M3 15V5.5A2.5 2.5 0 0 1 5.5 3H15" /></svg>
              </span>
              <span className="flex flex-col">
                <span className="text-lg font-medium">Your backlog</span>
                <span className="text-sm opacity-70">Up to {backlogRoom} old screenshots, once.</span>
              </span>
            </button>
            <input ref={backlogPicker} type="file" accept="image/*" multiple hidden
              onChange={(e) => { const list = [...(e.target.files ?? [])].slice(0, backlogRoom); if (list.length) { void startBacklog(list); close(); } }} />
          </>}
          </div>
          <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => setFiles([...(e.target.files ?? [])].slice(0, 20))} />
          {files.length > 0 && (
            <div className="flex flex-col gap-md">
              <ul className="no-scrollbar -mx-lg flex gap-sm overflow-x-auto px-lg">
                {files.map((f, i) => <li key={i} className="shrink-0"><img src={URL.createObjectURL(f)} alt="" className="h-20 w-20 rounded-[16px] object-cover" /></li>)}
              </ul>
              <button onClick={() => send()} disabled={busy} className="h-14 rounded-full bg-[var(--ground)] text-lg font-medium text-[var(--fg)] disabled:opacity-60">
                {busy ? 'Adding…' : files.length === 1 ? 'Add 1 screenshot' : `Add ${files.length} screenshots`}
              </button>
            </div>
          )}

          {/* A note belongs to one thing: a single link or a single screenshot. With several screenshots there's no note. */}
          {(link.trim() !== '' || files.length > 0) && files.length <= 1 && (noting
            ? <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dea says the ramen is worth the queue" aria-label="Note"
                className={`h-14 rounded-full px-lg outline-none placeholder:text-[var(--ground)] placeholder:opacity-55 ${soft}`} />
            : <button onClick={() => setNoting(true)} className="flex items-center gap-sm self-start text-base font-medium opacity-80">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
                Add a note
              </button>)}
          </fieldset>
          {msg && (
            <p role={msg.ok ? 'status' : 'alert'} className={`flex items-start gap-sm rounded-[20px] px-lg py-md ${msg.ok ? 'bg-[var(--ground)] text-[var(--fg)]' : soft}`}>
              {msg.ok && <svg width="18" height="18" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="mt-[3px] shrink-0"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              <span>{msg.text}</span>
            </p>
          )}

          {recent.length > 0 && (
            <div className="flex flex-col gap-xs pt-sm">
              <h3 className="text-sm font-medium opacity-70">Recently added</h3>
              <ul className="flex flex-col">
                {recent.map((c, i) => (
                  <li key={c.id} className={`flex items-center gap-md py-sm ${i ? 'border-t border-[color-mix(in_srgb,var(--ground)_12%,transparent)]' : ''}`}>
                    {c.image_url
                      ? <img src={c.image_url} alt="" className="h-11 w-11 shrink-0 rounded-[12px] object-cover" />
                      : <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${soft}`}>↗</span>}
                    <span className="min-w-0 flex-1 truncate">{c.note ?? c.ig_post_url ?? 'Screenshot'}</span>
                    <span className="shrink-0 text-sm opacity-70">{STATUS[c.status]}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {left !== null && left > 0 && <p className="text-sm opacity-70">You can add {left} more today.</p>}
        </div>
      </div>
    </div>
  );
}
