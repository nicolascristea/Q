import { useEffect, useMemo, useRef, useState } from 'react';
import { api, groups as groupsApi, guessCategory, LIBRARY_CATEGORIES, type Group, type Item, type LibraryCategory, type Sighting } from '../lib/api';
import { OnImage, Status } from './ItemCard';
import { CropImage } from './CropImage';
import { KINDS, typesOf } from '../lib/kinds';
import { facetLabel } from '../lib/queue';
import { Pattern } from './Pattern';
import { Message, Skeleton, ghost, solid, tick } from './ui';
import { Popover } from './Popover';
import { loadServices, mediaLinks } from '../lib/services';
import { ConfirmSheet } from './edge/ConfirmSheet';
import { QMark } from './Logo';
import type { ToastAction } from './ui';

// A phone-first sheet: picture, the essentials, one main action, then links, sharing, where it was seen and details.
// Full screen on phones, a centred card from tablet up.
// onUndoable: after Mark done, Skip or Delete the sheet closes and the list shows a toast with Undo.
// libraryOwner: Nick's accounts, who can move things with an image into the Selflux Design Library.
export function ItemDetail({ id, onClose, onChanged, onUndoable, libraryOwner = false }: {
  id: string; onClose: () => void; onChanged: () => void; onUndoable?: (text: string, undo: ToastAction) => void; libraryOwner?: boolean;
}) {
  const [data, setData] = useState<{ item: Item; sightings: Sighting[] } | null>(null);
  const [error, setError] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [addingTag, setAddingTag] = useState(false);
  // Delete on something others have asks first, in a sheet.
  const [askDelete, setAskDelete] = useState(false);
  // Move to Design Library opens a sheet with the category Q guessed, which you can change.
  const [moveTo, setMoveTo] = useState<LibraryCategory | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  // Just moved to a category whose types don't include the old one: the type menu opens by itself.
  const [askType, setAskType] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { api.item(id).then(setData).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, []);

  // Run a change, then reload the thing.
  async function act(fn: () => Promise<unknown>) {
    try { await fn(); setData(await api.item(id)); onChanged(); } catch (e) { setError((e as Error).message); }
  }
  // Tags: typed ones are saved on Enter, on the tick, or when you tap away. Commas make several at once.
  // A failed save keeps what you typed and says why, next to the tags.
  const [tagError, setTagError] = useState('');
  async function saveTags() {
    if (!item) return;
    const fresh = tagDraft.split(',').map((t) => t.trim().toLowerCase()).filter((t) => t && !item.tags.includes(t));
    if (fresh.length === 0) { setTagDraft(''); setAddingTag(false); return; }
    setTagError('');
    try { await api.setTags(item.id, [...item.tags, ...fresh]); setData(await api.item(id)); onChanged(); setTagDraft(''); setAddingTag(false); }
    catch (e) { setTagError(`Couldn't save that tag: ${(e as Error).message}`); }
  }
  const close = () => dialog.current?.close();
  // Moving takes it off your lists at once; the Mac mini files it on its next pass. Undo works until then.
  async function moveToLibrary(category: LibraryCategory) {
    if (!item) return;
    const itemId = item.id;
    try { await api.moveToLibrary(itemId, category); } catch (e) { setError((e as Error).message); return; }
    onChanged(); close();
    onUndoable?.('Moved to Design Library', { label: 'Undo', run: async () => { await api.undoLibrary(itemId).catch(() => {}); onChanged(); } });
  }
  // Mark done, Skip and Delete close the sheet, and Undo puts back the status and any shares Delete withdrew.
  async function leave(change: () => Promise<unknown>, text: string, withdrawn: Item['shares'] = []) {
    if (!item) return;
    const { id: itemId, status } = item;
    try { await change(); } catch (e) { setError((e as Error).message); return; }
    onChanged(); close();
    onUndoable?.(text, { label: 'Undo', run: async () => {
      for (const s of withdrawn ?? []) await api.share(itemId, s.group_id, s.note).catch(() => {});
      await api.setStatus(itemId, status).catch(() => {});
      onChanged();
    } });
  }
  const item = data?.item;
  // The types to pick from for this category, plus the one it has if the daily run used another word.
  const types = item ? [...new Set([...typesOf(item.kind), ...(item.subtype ? [item.subtype] : [])])] : [];
  const kindWord = (KINDS.find((k) => k.id === item?.kind)?.label ?? 'thing').toLowerCase();
  // A new category keeps the type when it still fits (a drama film that's really a TV show); otherwise the type is cleared and the menu opens.
  function changeKind(kind: string) {
    if (!item) return;
    const keep = !!item.subtype && typesOf(kind).includes(item.subtype);
    setAskType(!keep && typesOf(kind).length > 0);
    act(() => api.setKind(item.id, kind, keep ? item.subtype : null));
  }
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
  const myShares = item?.shares?.filter((s) => s.mine) ?? [];
  // Who else is in the Qs you shared it to, for the Delete sheet.
  const others = [...new Set(groups.filter((g) => myShares.some((s) => s.group_id === g.id))
    .flatMap((g) => g.members.filter((m) => !m.me).map((m) => m.name.split(' ')[0])))];
  const sharedIn = [...new Set(myShares.map((s) => s.group))];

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
          : <Skeleton className="aspect-[4/3] w-full rounded-none" />}
        {sharedBy.length > 0 && <OnImage big>Shared by {sharedBy.map((s) => s.by).join(', ')} in {sharedBy[0].group}</OnImage>}
      </div>

      <div className="flex flex-col gap-xl px-lg pt-lg pb-[calc(30px+env(safe-area-inset-bottom))]">
        {error && !item && (
          <Message role="alert" seed={id} title="Couldn't open this"
            action={<div className="flex gap-sm"><button onClick={() => { setError(''); api.item(id).then(setData).catch((e) => setError(e.message)); }} className={ghost}>Try again</button><button onClick={close} className={solid}>Close</button></div>}>
            {navigator.onLine ? error : "You're offline. Check your connection, then try again."}
          </Message>
        )}
        {error && item && <p role="alert" className="rounded-[18px] bg-[var(--panel)] px-lg py-md text-sm">{error}</p>}
        {!item && !error && (
          <div role="status" aria-label="Loading" className="flex flex-col gap-md">
            <Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-4/5" /><Skeleton className="h-5 w-1/2" />
            <Skeleton className="mt-sm h-12 w-full rounded-full" />
          </div>
        )}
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
                {item.status === 'done'
                  ? <p className="flex h-12 flex-1 items-center justify-center gap-xs rounded-full bg-[var(--panel)] font-medium text-[var(--fg-2)]">✓ You did this</p>
                  : <button onClick={() => leave(() => api.setStatus(item.id, 'done'), `${item.title} is done`)}
                      className={`flex-1 ${item.saved ? primary : secondary}`}>Mark done</button>}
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

            {/* One row per shared Q you're in, ticked when the thing is already in it (shared by you or anyone).
                Any number can be ticked; you can untick only your own share. */}
            {groups.length > 0 && (
              <Section title="Shared with">
                <ul className="flex flex-col">
                  {groups.map((g, i) => {
                    const mine = !!item.shares?.some((s) => s.group_id === g.id && s.mine);
                    const others = !!item.shares?.some((s) => s.group_id === g.id && !s.mine);
                    const on = mine || others;
                    const names = g.members.filter((m) => !m.me).map((m) => m.name.split(' ')[0]);
                    return (
                      <li key={g.id} className={i > 0 ? 'border-t border-[var(--panel)]' : ''}>
                        <button role="checkbox" aria-checked={on} disabled={others && !mine} onClick={() => act(() => mine ? api.unshare(item.id, g.id) : api.share(item.id, g.id))}
                          className="flex min-h-[56px] w-full items-center justify-between gap-md py-sm text-left">
                          <span className="flex min-w-0 flex-col">
                            <span className="font-medium">{g.name}</span>
                            {names.length > 0 && <span className="truncate text-sm text-[var(--fg-2)]">{names.join(', ')}</span>}
                          </span>
                          {on && <svg width="18" height="18" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0 text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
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

            <Section title="Category">
              {/* The same full-width pills and hanging menus as the list filters: the category, then what kind of it. */}
              <div className="flex flex-col gap-sm">
                <div className="seg">
                  <Popover label="Category" trigger={(open, toggle) => (
                    <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className="flex h-12 items-center gap-xs px-lg font-medium">
                      {KINDS.find((k) => k.id === item.kind)?.label ?? item.kind}
                      <span className="font-normal text-[var(--fg-2)]">· {KINDS.find((k) => k.id === item.kind)?.tab}</span>
                      {chevron}
                    </button>
                  )}>
                    {(close) => KINDS.map((k) => (
                      <button key={k.id} onClick={() => { close(); if (k.id !== item.kind) changeKind(k.id); }} aria-pressed={k.id === item.kind}
                        className="flex h-11 shrink-0 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]">
                        <span>{k.label} <span className="text-sm text-[var(--fg-2)]">{k.tab}</span></span>
                        {k.id === item.kind && tick}
                      </button>
                    ))}
                  </Popover>
                </div>
                {types.length > 0 && (
                  <div className="seg" key={item.kind}>
                    <Popover label={`What kind of ${kindWord}`} openOnMount={askType} trigger={(open, toggle) => (
                      <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className="flex h-12 items-center gap-xs px-lg font-medium">
                        {item.subtype
                          ? <>{facetLabel(item.subtype)}<span className="font-normal text-[var(--fg-2)]">· kind of {kindWord}</span></>
                          : <span className="font-normal text-[var(--fg-2)]">What kind of {kindWord}?</span>}
                        {chevron}
                      </button>
                    )}>
                      {(close) => [...types, null].map((t) => (
                        <button key={t ?? '_none'} onClick={() => { close(); setAskType(false); if (t !== (item.subtype ?? null)) act(() => api.setKind(item.id, item.kind, t)); }}
                          aria-pressed={t === (item.subtype ?? null)}
                          className="flex h-11 shrink-0 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]">
                          <span className={t ? '' : 'text-[var(--fg-2)]'}>{t ? facetLabel(t) : 'No type'}</span>
                          {t === (item.subtype ?? null) && tick}
                        </button>
                      ))}
                    </Popover>
                  </div>
                )}
              </div>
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
                      <form onSubmit={(e) => { e.preventDefault(); saveTags(); }}>
                        <input autoFocus value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onBlur={saveTags} autoCapitalize="none"
                          placeholder="New tag" aria-label="New tag" enterKeyHint="done"
                          className="h-8 w-[140px] rounded-full bg-transparent px-md text-sm ring-1 ring-[var(--label)] outline-none placeholder:text-[var(--fg-2)]" />
                      </form>
                    </li>
                  )}
                </ul>
                {/* + opens the field; while it's open the same button saves. onMouseDown stops the field blurring first. */}
                <button onMouseDown={(e) => e.preventDefault()} onClick={() => (addingTag ? saveTags() : setAddingTag(true))} aria-label={addingTag ? 'Save tag' : 'Add a tag'}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${addingTag ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)] hover:bg-[var(--panel)]'}`}>
                  {addingTag
                    ? <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    : <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>}
                </button>
              </div>
              {tagError && <p role="alert" className="text-sm">{tagError}</p>}
            </Section>

            <div className="flex flex-col items-center gap-md pt-sm">
              {libraryOwner && item.image_url && <LibraryAction item={item} onMove={() => setMoveTo(item.library?.category ?? guessCategory(item))}
                onKeep={() => act(() => api.undoLibrary(item.id))} />}
              {/* Whoever added it can Delete (off their lists and out of their groups); everyone else can Skip (off their own lists).
                  Both are restorable from Showing … skipped or deleted. */}
              {item.status !== 'dismissed' && (
                <button onClick={() => item.added_by_me
                    ? (myShares.length > 0 ? setAskDelete(true) : leave(() => api.remove(item.id), `Deleted ${item.title}`))
                    : leave(() => api.setStatus(item.id, 'dismissed'), `Skipped ${item.title}`)}
                  className="h-10 px-md text-sm text-[var(--fg-2)] underline underline-offset-4">
                  {item.added_by_me ? 'Delete from your Q' : 'Skip this'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
      {moveTo && item && (
        <ConfirmSheet title="Move to Design Library" actions={[
          { label: 'Move to library', kind: 'primary', onClick: () => { const c = moveTo; setMoveTo(null); moveToLibrary(c); } },
          { label: 'Cancel', kind: 'quiet', onClick: () => setMoveTo(null) },
        ]}>
          <p className="text-sm font-medium">File it as</p>
          <div role="radiogroup" aria-label="Library category" className="flex flex-wrap gap-sm">
            {LIBRARY_CATEGORIES.map((c) => (
              <button key={c.id} role="radio" aria-checked={moveTo === c.id} onClick={() => setMoveTo(c.id)}
                className={`h-10 rounded-full px-md text-base transition-colors ${moveTo === c.id ? 'bg-[var(--fg)] text-[var(--ground)]' : 'text-[var(--fg)] ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]'}`}>
                {c.label}
              </button>
            ))}
          </div>
          <p>It leaves your lists and goes to the library with a thumbnail, a description and style tags. Anyone you shared it with keeps it. You'll find it in Activity.</p>
        </ConfirmSheet>
      )}
      {askDelete && item && (
        <ConfirmSheet title={`Delete ${item.title}?`} actions={[
          { label: 'Take it out of my lists', kind: 'primary', onClick: () => { setAskDelete(false); leave(() => api.setStatus(item.id, 'dismissed'), `Took ${item.title} out of your lists`); } },
          { label: 'Delete for everyone', onClick: () => { setAskDelete(false); leave(() => api.remove(item.id), `Deleted ${item.title} for everyone`, myShares); } },
          { label: 'Cancel', kind: 'quiet', onClick: () => setAskDelete(false) },
        ]}>
          <p>
            {others.length > 0 ? `${listNames(others)} ${others.length === 1 ? 'has' : 'have'} it` : "It's shared"} in {sharedIn.map((g, i) => <span key={g}>{i > 0 && (i === sharedIn.length - 1 ? ' and ' : ', ')}{g} <QMark /></span>)}
            {notes.length > 0 && `, with ${notes.length === 1 ? 'a note' : `${notes.length} notes`}`}. Taking it out of your lists leaves it with them.
          </p>
        </ConfirmSheet>
      )}
    </dialog>
  );
}

// The library line at the foot of the sheet: filed, waiting for the Mac mini, suggested by Q, or the Move button.
// It's a secondary button so Mark done stays the screen's one primary.
function LibraryAction({ item, onMove, onKeep }: { item: Item; onMove: () => void; onKeep: () => void }) {
  const lib = item.library;
  if (item.in_library || lib?.status === 'done') return <p className="text-sm text-[var(--fg-2)]">In the Design Library</p>;
  if (lib?.status === 'queued') return (
    <p className="text-center text-sm text-[var(--fg-2)]">Waiting to go to the Design Library.{' '}
      <button onClick={onKeep} className="underline underline-offset-4">Keep it in Q</button></p>
  );
  return (
    <>
      {lib?.status === 'suggested' && <p className="text-center text-sm text-[var(--fg-2)]">This looks like inspiration for the Design Library.</p>}
      <button onClick={onMove} className={`${secondary} w-full`}>Move to Design Library</button>
    </>
  );
}

const listNames = (n: string[]) => n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;

const chevron = <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
const primary = 'h-12 rounded-full bg-[var(--fg)] px-lg font-medium text-[var(--ground)] transition-opacity duration-200 hover:opacity-90';
const secondary = 'h-12 rounded-full px-lg font-medium ring-1 ring-[var(--fg-2)] transition-colors duration-200 hover:bg-[var(--panel)]';
const pill = 'flex h-10 items-center gap-xs rounded-full px-lg text-sm ring-1 ring-[var(--label)] transition-colors duration-200 hover:bg-[var(--panel)]';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-sm">
      <h3 className="text-xs tracking-[0.1em] uppercase text-[var(--label)]">{title}</h3>
      {children}
    </section>
  );
}

function linkLabel(k: string): string {
  if (k === 'open') return 'Website';
  return k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ');
}
