import { QMark } from './Logo';
import { useEffect, useRef, useState } from 'react';
import { inputs, type Capture } from '../lib/api';

const STATUS: Record<Capture['status'], string> = {
  new: 'Waiting to be read',
  processing: 'Being read',
  done: 'In your Q',
  no_items: 'Nothing found',
  error: "Couldn't read",
};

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

export function Add({ fromShare }: { fromShare: boolean }) {
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [recent, setRecent] = useState<Capture[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const load = () => inputs.recent().then((r) => { setRecent(r.captures); setLeft(r.remaining_today); }).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!fromShare) return;
    takeShared().then((s) => {
      if (!s) return;
      setFiles(s.files);
      setLink(s.text);
      history.replaceState(null, '', '/');
    });
  }, [fromShare]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!link.trim() && files.length === 0) { setMsg('Add a screenshot or paste a link.'); return; }
    setBusy(true); setMsg('');
    const form = new FormData();
    if (link.trim()) form.set('text', link.trim());
    if (note.trim()) form.set('note', note.trim());
    files.forEach((f) => form.append('file', f));
    try {
      const r = await inputs.add(form);
      const dupes = r.results.filter((x) => x.status === 'already_caught').length;
      const problems = r.results.filter((x) => x.error).map((x) => x.error);
      setMsg([
        r.queued ? `Added ${r.queued} to your Q. ${r.queued === 1 ? 'It' : 'They'}'ll show up in a few minutes.` : '',
        dupes ? `${dupes} ${dupes === 1 ? 'was' : 'were'} already in Q, so ${dupes === 1 ? "it's" : "they're"} in your Q now.` : '',
        ...problems,
      ].filter(Boolean).join(' '));
      setLink(''); setNote(''); setFiles([]);
      if (picker.current) picker.current.value = '';
      load();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex max-w-[600px] flex-col gap-xl">
      <form onSubmit={send} className="flex flex-col gap-md">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Add to your <QMark weight="light" /></h2>
        <p className="text-[var(--fg-2)]">Something to read, watch, listen to or visit: a screenshot of a post, or a link to a film, book or place. For Instagram, send a screenshot: <QMark /> can't open Instagram links without signing in.</p>

        <label htmlFor="add-files" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Screenshots</label>
        <input id="add-files" ref={picker} type="file" accept="image/*" multiple
          onChange={(e) => setFiles([...(e.target.files ?? [])].slice(0, 20))}
          className="rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle file:mr-md file:rounded-sm file:border-0 file:bg-[var(--fg)] file:px-md file:py-xs file:text-[var(--ground)]" />
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-sm">
            {files.map((f, i) => (
              <li key={i}><img src={URL.createObjectURL(f)} alt="" className="h-20 w-20 rounded-sm object-cover" /></li>
            ))}
          </ul>
        )}

        <label htmlFor="add-link" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Link</label>
        <input id="add-link" value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="https://letterboxd.com/film/…"
          className="h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />

        <label htmlFor="add-note" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Note (optional)</label>
        <input id="add-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Dea says the ramen is worth the queue"
          className="h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />

        <button disabled={busy} className="h-10 rounded-sm bg-[var(--fg)] font-medium text-[var(--ground)] disabled:opacity-60">
          {busy ? 'Adding…' : files.length > 1 ? `Add ${files.length} screenshots` : <>Add to your <QMark weight="medium" scale={1.25} /></>}
        </button>
        {left !== null && <p className="text-sm text-[var(--fg-2)]">You can add {left} more today.</p>}
        {msg && <p role="status">{msg}</p>}
      </form>

      {recent.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Recently added</h3>
          <ul className="flex flex-col gap-sm">
            {recent.map((c) => (
              <li key={c.id} className="flex items-center gap-md rounded-sm bg-[var(--panel)] p-sm shadow-inset-subtle">
                {c.image_url
                  ? <img src={c.image_url} alt="" className="h-12 w-12 shrink-0 rounded-sm object-cover" />
                  : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm text-[var(--fg-2)] ring-1 ring-[var(--fg-2)]">↗</span>}
                <span className="min-w-0 flex-1 truncate">{c.ig_post_url ?? c.note ?? 'Screenshot'}</span>
                <span className="shrink-0 text-sm text-[var(--fg-2)]">
                  {STATUS[c.status]}{c.status === 'done' && c.items ? ` · ${c.items} ${c.items === 1 ? 'thing' : 'things'}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
