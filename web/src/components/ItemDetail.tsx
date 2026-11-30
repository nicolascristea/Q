import { useEffect, useRef, useState } from 'react';
import { api, groups as groupsApi, type Group, type Item, type Sighting } from '../lib/api';
import { meta, WhenBadge } from './ItemCard';
import { CropImage } from './CropImage';
import { KINDS } from '../lib/kinds';
import { MediaLinks } from './MediaLinks';

export function ItemDetail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [data, setData] = useState<{ item: Item; sightings: Sighting[] } | null>(null);
  const [error, setError] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { api.item(id).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, []);

  async function act(fn: () => Promise<unknown>) {
    try { await fn(); setData(await api.item(id)); onChanged(); } catch (e) { setError((e as Error).message); }
  }
  const item = data?.item;
  const links = item ? Object.entries({ ...(item.url ? { open: item.url } : {}), ...item.links }) : [];

  return (
    <dialog ref={dialog} onClose={onClose}
      className="m-auto max-h-[90vh] w-[min(900px,calc(100vw-30px))] overflow-y-auto rounded-md bg-[var(--ground)] p-0 text-[var(--fg)] shadow-[20px_20px_40px_0px_rgba(0,0,0,0.25)] backdrop:bg-black/50">
      <div className="flex flex-col gap-lg p-lg desktop:p-xl">
        <div className="flex items-start justify-between gap-md">
          <div>
            {item && <span className="text-xs tracking-[0.1em] uppercase text-[var(--label)]">{item.kind}{item.intent ? ` · ${item.intent}` : ''}{item.travel ? ` · ${item.travel === 'road_trip' ? 'road trip' : 'far away'}` : ''}</span>}
            <h2 className="text-[32px] leading-tight font-light tracking-[-1px] tablet:text-[38px]">{item?.title ?? 'Loading…'}</h2>
            {item && meta(item) && <p className="mt-xs text-[var(--fg-2)]">{meta(item)}</p>}
            {item?.kind === 'event' && <div className="mt-xs flex"><WhenBadge item={item} /></div>}
          </div>
          <button onClick={() => dialog.current?.close()} className="h-9 rounded-sm px-md ring-1 ring-[var(--fg-2)]" aria-label="Close">Close</button>
        </div>
        {error && <p role="alert">{error}</p>}
        {item && (
          <>
            <div className="flex flex-wrap gap-sm">
              {(['to_do', 'done'] as const).map((s) => (
                <button key={s} onClick={() => act(() => api.setStatus(item.id, s))} aria-pressed={item.status === s}
                  className={`h-9 rounded-sm px-md text-sm ${item.status === s ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
                  {s === 'to_do' ? 'To do' : 'Done'}
                </button>
              ))}
              <label className="flex h-9 items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">
                <span className="text-[var(--fg-2)]">Category</span>
                <select value={item.kind} onChange={(e) => act(() => api.setKind(item.id, e.target.value))} className="bg-transparent font-medium outline-none">
                  {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label} · {k.tab}</option>)}
                </select>
              </label>
              {!item.saved && <button onClick={() => act(() => api.save(item.id))} className="h-9 rounded-sm px-md text-sm ring-1 ring-[var(--label)]">Save to my pile</button>}
              {groups.map((g) => {
                const mine = item.shares?.some((s) => s.group_id === g.id && s.mine);
                return (
                  <button key={g.id} aria-pressed={!!mine}
                    onClick={() => act(() => mine ? api.unshare(item.id, g.id) : api.share(item.id, g.id))}
                    className={`h-9 rounded-sm px-md text-sm ${mine ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--label)]'}`}>
                    {mine ? `Shared with ${g.name}` : item.private ? `Private · share with ${g.name}` : `Share with ${g.name}`}
                  </button>
                );
              })}
              {item.tab === 'design' && (
                <button disabled title="Coming in the next release" className="h-9 rounded-sm px-md text-sm opacity-60 ring-1 ring-[var(--fg-2)]">
                  {item.in_library ? 'In Design Library' : 'Send to Design Library'}
                </button>
              )}
              {/* Whoever added it can Delete (off their lists and out of their groups); everyone else can Skip (off their own lists).
                  Both are restorable from Showing … skipped or deleted. */}
              {item.status === 'dismissed'
                ? <button onClick={() => act(() => api.setStatus(item.id, 'to_do'))} className="h-9 rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">Restore</button>
                : <button onClick={() => act(async () => { await (item.added_by_me ? api.remove(item.id) : api.setStatus(item.id, 'dismissed')); dialog.current?.close(); })}
                    className="h-9 rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]">{item.added_by_me ? 'Delete' : 'Skip'}</button>}
            </div>
            <MediaLinks item={item} />
            {links.length > 0 && (
              <ul className="flex flex-wrap gap-md">
                {links.map(([k, v]) => <li key={k}><a href={v} target="_blank" rel="noreferrer" className="text-[var(--label)] underline underline-offset-4">{k}</a></li>)}
              </ul>
            )}
            <section aria-label="Tags" className="flex flex-col gap-sm">
              <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Tags</h3>
              <ul className="flex flex-wrap gap-xs">
                {item.tags.map((t) => (
                  <li key={t}>
                    <button onClick={() => act(() => api.setTags(item.id, item.tags.filter((x) => x !== t)))}
                      className="rounded-sm bg-[var(--panel)] px-sm py-[2px] text-sm" aria-label={`Remove tag ${t}`}>{t} ×</button>
                  </li>
                ))}
              </ul>
              <form onSubmit={(e) => { e.preventDefault(); if (tagDraft.trim()) act(() => api.setTags(item.id, [...item.tags, tagDraft])).then(() => setTagDraft('')); }}>
                <input value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} placeholder="Add a tag"
                  className="h-9 w-full max-w-[320px] rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" />
              </form>
            </section>
            {item.shares && item.shares.length > 0 && (
              <section className="flex flex-col gap-sm">
                <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Shared</h3>
                {item.shares.map((s, i) => <p key={i}>{s.by} in {s.group}{s.note ? `: “${s.note}”` : ''}</p>)}
              </section>
            )}
            <section className="flex flex-col gap-sm">
              <h3 className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Seen {data!.sightings.length} {data!.sightings.length === 1 ? 'time' : 'times'}</h3>
              <ul className="grid grid-cols-1 gap-md tablet:grid-cols-2">
                {data!.sightings.map((s) => (
                  <li key={s.id} className="flex gap-md rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
                    {s.image_url && <a href={s.image_url} target="_blank" rel="noreferrer" className="shrink-0"><CropImage src={s.image_url} alt="Screenshot" className="h-24 w-24 rounded-xs" /></a>}
                    <div className="flex min-w-0 flex-col gap-xs text-sm">
                      <span className="text-[var(--fg-2)]">{new Date(s.captured_at).toLocaleDateString()}{s.ig_handle ? ` · @${s.ig_handle}` : ''}</span>
                      {s.evidence && <p className="leading-5">{s.evidence}</p>}
                      {s.ig_post_url && <a href={s.ig_post_url} target="_blank" rel="noreferrer" className="text-[var(--label)] underline underline-offset-4">Instagram post</a>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </dialog>
  );
}
