import { useEffect, useMemo, useRef, useState } from 'react';
import { api, groups as groupsApi, type Group, type Item, type Sighting } from '../lib/api';
import { OnImage, Status } from './ItemCard';
import { CropImage } from './CropImage';
import { KINDS } from '../lib/kinds';
import { Pattern } from './Pattern';
import { loadServices, mediaLinks } from '../lib/services';

// A phone-first sheet: picture, the essentials, one main action, then links, sharing, where it was seen and details.
// Full screen on phones, a centred card from tablet up.
export function ItemDetail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [data, setData] = useState<{ item: Item; sightings: Sighting[] } | null>(null);
  const [error, setError] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [addingTag, setAddingTag] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { api.item(id).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, []);

  async function act(fn: () => Promise<unknown>) {
    try { await fn(); setData(await api.item(id)); onChanged(); } catch (e) { setError((e as Error).message); }
  }
  const close = () => dialog.current?.close();
  const item = data?.item;
  const sightings = data?.sightings ?? [];
  const hero = item?.image_url ?? sightings.find((s) => s.image_url)?.image_url ?? null;
  // Every way out of Q in one place: the thing's own links, then where to watch, listen or read it.
  const media = useMemo(() => (item ? mediaLinks(item, loadServices()) : null), [item]);
  const links = item ? [
    ...Object.entries({ ...(item.url ? { open: item.url } : {}), ...item.links }).map(([k, href]) => ({ label: linkLabel(k), href })),
    ...(media?.links ?? []),
  ] : [];
  const byline = item ? [item.creator, item.year, item.price_text].filter(Boolean).join(' · ') : '';
  const notes = item?.shares?.filter((s) => !s.mine && s.note) ?? [];
  const sharedBy = item?.shares?.filter((s) => !s.mine) ?? [];

  return (
    <dialog ref={dialog} onClose={onClose}
      className="sheet m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-[var(--ground)] p-0 text-[var(--fg)] backdrop:bg-black/60 tablet:m-auto tablet:h-auto tablet:max-h-[90vh] tablet:w-[560px] tablet:rounded-lg tablet:shadow-[20px_20px_40px_0px_rgba(0,0,0,0.25)]">
      {/* Close floats over the picture and stays put while the sheet scrolls. */}
      <div className="sticky top-0 z-10 -mb-[64px] flex h-[64px] items-center justify-end px-md">
        <button onClick={close} aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors duration-200 hover:bg-black/60">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>

      <div className="relative">
        {hero
          ? <div className="flex aspect-[4/3] items-center overflow-hidden bg-[var(--panel)]"><CropImage src={hero} alt="" className="w-full" /></div>
          : item ? <Pattern tab={item.tab} kind={item.kind} title={item.title} className="aspect-[4/3] w-full" />
          : <div className="aspect-[4/3] bg-[var(--panel)]" />}
        {sharedBy.length > 0 && <OnImage big>Shared by {sharedBy.map((s) => s.by).join(', ')} in {sharedBy[0].group}</OnImage>}
      </div>

      <div className="flex flex-col gap-xl px-lg pt-lg pb-[calc(30px+env(safe-area-inset-bottom))]">
        {error && <p role="alert" className="rounded-sm bg-[var(--panel)] p-md text-sm">{error}</p>}
        {!item && !error && <p className="text-[var(--fg-2)]">Loading…</p>}
        {item && (
          <>
            <header className="flex flex-col gap-sm">
              <Status item={item} />
              <h2 className="text-[30px] leading-[1.1] font-light tracking-[-0.5px] tablet:text-[36px]">{item.title}</h2>
              {byline && <p className="text-[var(--fg-2)]">{byline}</p>}
              {item.address && (
                <a href={`https://maps.apple.com/?q=${encodeURIComponent(`${item.title}, ${item.address}`)}`} target="_blank" rel="noreferrer"
                  className="flex items-start gap-xs text-[var(--fg-2)] underline-offset-4 hover:underline">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-[3px] shrink-0"><path d="M8 14.5s4.5-4.2 4.5-7.8a4.5 4.5 0 0 0-9 0c0 3.6 4.5 7.8 4.5 7.8z" stroke="currentColor" strokeWidth="1.4" /><circle cx="8" cy="6.7" r="1.6" fill="currentColor" /></svg>
                  <span>{item.address}</span>
                </a>
              )}
            </header>

            {/* The one thing you came to do: add it, or tick it off. */}
            {item.status === 'dismissed' ? (
              <button onClick={() => act(() => api.setStatus(item.id, 'to_do'))} className={primary}>Restore to your Q</button>
            ) : (
              <div className="flex gap-sm">
                {!item.saved && <button onClick={() => act(() => api.save(item.id))} className={`${primary} flex-1`}>Add to your Q</button>}
                <button onClick={() => act(() => api.setStatus(item.id, item.status === 'done' ? 'to_do' : 'done'))} aria-pressed={item.status === 'done'}
                  className={`flex-1 ${item.saved && item.status !== 'done' ? primary : secondary}`}>
                  {item.status === 'done' ? '✓ Done' : 'Mark done'}
                </button>
              </div>
            )}

            {notes.map((s, i) => (
              <blockquote key={i} className="rounded-md bg-[var(--panel)] p-md shadow-inset-subtle">
                <p>“{s.note}”</p>
                <footer className="mt-xs text-sm text-[var(--fg-2)]">{s.by}, in {s.group}</footer>
              </blockquote>
            ))}

            {links.length > 0 && (
              <Section title="Links">
                <ul className="flex flex-wrap gap-sm">
                  {links.map((l) => (
                    <li key={l.label + l.href}><a href={l.href} target="_blank" rel="noreferrer" className={pill}>
                      {l.label}
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </a></li>
                  ))}
                </ul>
              </Section>
            )}

            {/* One chip per group you're in; tap any number of them. Each one is its own share, so a thing can sit in several groups. */}
            {groups.length > 0 && (
              <Section title="Share with">
                {/* People, not links: each group is a row with its members' faces and a tick. Any number can be ticked. */}
                <ul className="flex flex-col overflow-hidden rounded-md bg-[var(--panel)] shadow-inset-subtle">
                  {groups.map((g, i) => {
                    const on = !!item.shares?.some((s) => s.group_id === g.id && s.mine);
                    const others = g.members.filter((m) => !m.me);
                    return (
                      <li key={g.id} className={i > 0 ? 'border-t border-[var(--panel)]' : ''}>
                        <button role="checkbox" aria-checked={on} onClick={() => act(() => on ? api.unshare(item.id, g.id) : api.share(item.id, g.id))}
                          className="flex min-h-[60px] w-full items-center gap-md px-md py-sm text-left transition-colors duration-200 hover:bg-[var(--panel)]">
                          <Faces names={others.map((m) => m.name)} />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="font-medium">{g.name}</span>
                            <span className="truncate text-sm text-[var(--fg-2)]">{others.length ? listNames(others.map((m) => m.name.split(' ')[0])) : 'Just you so far'}</span>
                          </span>
                          <span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${on ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
                            {on && <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-sm text-[var(--fg-2)]">{shareLine(groups, item)}</p>
              </Section>
            )}

            {sightings.length > 0 && (
              <Section title={`Seen ${sightings.length} ${sightings.length === 1 ? 'time' : 'times'}`}>
                <ul className="no-scrollbar -mx-lg flex snap-x snap-mandatory gap-sm overflow-x-auto px-lg">
                  {sightings.map((s) => (
                    <li key={s.id} className={`flex shrink-0 snap-start flex-col overflow-hidden rounded-md bg-[var(--panel)] shadow-inset-subtle ${sightings.length > 1 ? 'w-[78%] tablet:w-[60%]' : 'w-full'}`}>
                      {s.image_url && s.image_url.split('?')[0] !== hero?.split('?')[0] && (
                        <a href={s.image_url} target="_blank" rel="noreferrer" className="flex aspect-[16/9] items-center overflow-hidden" aria-label="Open screenshot">
                          <CropImage src={s.image_url} alt="" className="w-full" />
                        </a>
                      )}
                      <div className="flex flex-col gap-xs p-md text-sm">
                        <span className="text-[var(--fg-2)]">{new Date(s.captured_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}{s.ig_handle ? ` · @${s.ig_handle}` : ''}</span>
                        {s.evidence && <p className="leading-5">{s.evidence}</p>}
                        {s.ig_post_url && <a href={s.ig_post_url} target="_blank" rel="noreferrer" className="text-[var(--label)] underline underline-offset-4">View on Instagram</a>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Section title="Type">
              <label className="relative flex h-12 items-center rounded-md bg-[var(--panel)] px-md shadow-inset-subtle">
                <span className="sr-only">Type</span>
                <select value={item.kind} onChange={(e) => act(() => api.setKind(item.id, e.target.value))}
                  className="h-full w-full appearance-none bg-transparent pr-xl outline-none">
                  {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label} · {k.tab}</option>)}
                </select>
                <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="pointer-events-none absolute right-md text-[var(--fg-2)]"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              </label>
            </Section>

            <Section title="Tags">
              <div className="flex items-start gap-sm">
                <ul className="flex min-h-10 flex-1 flex-wrap items-center gap-xs">
                  {item.tags.length === 0 && !addingTag && <li className="text-sm text-[var(--fg-2)]">No tags yet</li>}
                  {item.tags.map((t) => (
                    <li key={t}>
                      <button onClick={() => act(() => api.setTags(item.id, item.tags.filter((x) => x !== t)))} aria-label={`Remove tag ${t}`}
                        className="flex h-8 items-center gap-xs rounded-full bg-[var(--panel)] pr-sm pl-md text-sm">
                        {t}<span aria-hidden="true" className="text-[var(--fg-2)]">×</span>
                      </button>
                    </li>
                  ))}
                  {addingTag && (
                    <li>
                      <form onSubmit={(e) => { e.preventDefault(); if (tagDraft.trim()) act(() => api.setTags(item.id, [...item.tags, tagDraft])).then(() => { setTagDraft(''); setAddingTag(false); }); }}>
                        <input autoFocus value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onBlur={() => { if (!tagDraft.trim()) setAddingTag(false); }}
                          placeholder="New tag" aria-label="New tag" enterKeyHint="done"
                          className="h-8 w-[140px] rounded-full bg-transparent px-md text-sm ring-1 ring-[var(--label)] outline-none placeholder:text-[var(--fg-2)]" />
                      </form>
                    </li>
                  )}
                </ul>
                <button onClick={() => setAddingTag(true)} aria-label="Add a tag"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ring-[var(--fg-2)] transition-colors duration-200 hover:bg-[var(--panel)]">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                </button>
              </div>
            </Section>

            <div className="flex flex-col items-center gap-md pt-sm">
              {item.tab === 'design' && (
                <button disabled title="Coming in the next release" className={`${secondary} w-full opacity-60`}>
                  {item.in_library ? 'In Design Library' : 'Send to Design Library'}
                </button>
              )}
              {/* Whoever added it can Delete (off their lists and out of their groups); everyone else can Skip (off their own lists).
                  Both are restorable from Showing … skipped or deleted. */}
              {item.status !== 'dismissed' && (
                <button onClick={() => act(async () => { await (item.added_by_me ? api.remove(item.id) : api.setStatus(item.id, 'dismissed')); close(); })}
                  className="h-10 px-md text-sm text-[var(--fg-2)] underline underline-offset-4">
                  {item.added_by_me ? 'Delete from your Q' : 'Skip this'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

const primary = 'h-12 rounded-full bg-[var(--fg)] px-lg font-medium text-[var(--ground)] transition-opacity duration-200 hover:opacity-90';
const secondary = 'h-12 rounded-full px-lg font-medium ring-1 ring-[var(--fg-2)] transition-colors duration-200 hover:bg-[var(--panel)]';
const pill = 'flex h-10 items-center gap-xs rounded-full px-lg text-sm ring-1 ring-[var(--label)] transition-colors duration-200 hover:bg-[var(--panel)]';

// "Shared with Family and Climbing crew" / "Only in your Q".
function shareLine(groups: Group[], item: Item): string {
  const names = groups.filter((g) => item.shares?.some((s) => s.group_id === g.id && s.mine)).map((g) => g.name);
  if (names.length === 0) return 'Only in your Q. Tap a group to share it.';
  return `Shared with ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`}`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-sm">
      <h3 className="text-xs tracking-[0.1em] uppercase text-[var(--label)]">{title}</h3>
      {children}
    </section>
  );
}

// Up to three overlapping initials, then +N.
function Faces({ names }: { names: string[] }) {
  const shown = names.slice(0, 3);
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center">
      {shown.length === 0 && <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg-2)] text-sm font-medium text-[var(--ground)]">+</span>}
      {shown.map((n, i) => (
        <span key={i} className={`flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg)] text-sm font-medium text-[var(--ground)] ring-2 ring-[var(--ground)] ${i > 0 ? '-ml-sm' : ''}`}>
          {(n.trim()[0] ?? '?').toUpperCase()}
        </span>
      ))}
      {names.length > 3 && <span className="-ml-sm flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg-2)] text-xs font-medium text-[var(--ground)] ring-2 ring-[var(--ground)]">+{names.length - 3}</span>}
    </span>
  );
}

function listNames(xs: string[]): string {
  // "Teo, Dea and you" / "Sam, Priya and 4 more" (you included).
  return xs.length <= 2 ? `${xs.join(', ')} and you` : `${xs.slice(0, 2).join(', ')} and ${xs.length - 1} more`;
}

function linkLabel(k: string): string {
  if (k === 'open') return 'Website';
  return k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ');
}
