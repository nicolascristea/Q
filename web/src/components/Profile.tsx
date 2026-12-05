import { useEffect, useState } from 'react';
import { account, api, type Item, type Me } from '../lib/api';
import { sentence, TABS } from '../lib/tabs';
import { geocode } from '../lib/geocode';
import { Services } from './Services';
import { Pattern } from './Pattern';
import { chevron, group, heading, Message, row, rowAction, rule, Skeleton } from './ui';
import { Popover } from './Popover';
import { YourData } from './YourData';


// Account: Profile (name, homes, sign out), Preferences (services) and Activity (done and skipped). Sharing lives on Shared Qs.
export function Profile({ name, email, onSaved, onSignOut, onOpen, version = 0, onInvites }: {
  name: { first: string; last: string }; email: string; onSaved: () => void; onSignOut: () => void;
  onOpen: (id: string) => void; version?: number; onInvites?: () => void;
}) {
  const [first, setFirst] = useState(name.first);
  const [last, setLast] = useState(name.last);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<'profile' | 'preferences' | 'activity'>('profile');
  useEffect(() => { setFirst(name.first); setLast(name.last); }, [name.first, name.last]);
  const changed = first.trim() !== name.first || last.trim() !== name.last;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!first.trim()) return;
    setMsg('');
    try { await account.saveProfile({ first_name: first, last_name: last }); setMsg('Saved.'); onSaved(); }
    catch (err) { setMsg((err as Error).message); }
  }

  return (
    <>
      <section className="mx-auto flex w-full max-w-[560px] flex-col gap-lg">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Account</h2>
        <div role="tablist" aria-label="Account sections" className="seg my-sm">
          {(['profile', 'preferences', 'activity'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`h-11 rounded-full text-sm font-medium capitalize transition-colors duration-200 ${tab === t ? 'bg-[var(--fg)] text-[var(--ground)]' : ''}`}>{t}</button>
          ))}
        </div>
        {tab === 'activity' && <Activity onOpen={onOpen} version={version} />}
        {tab === 'profile' && <ProfileTab first={first} last={last} setFirst={setFirst} setLast={setLast} changed={changed} save={save} msg={msg} email={email} onSignOut={onSignOut} onInvites={onInvites} />}
        {tab === 'preferences' && <Services />}
      </section>
    </>
  );
}

// A clean single-choice dropdown: the selected row gets a check on the right.
export function Pick<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <Popover label={label} trigger={(open, toggle) => (
      <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className="flex h-11 items-center gap-xs px-lg text-sm font-medium">
        {options.find((o) => o.id === value)?.label}
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
    )}>
      {(close) => (
        <div className="flex min-w-[220px] flex-col">
          {options.map((o) => (
            <button key={o.id} onClick={() => { onChange(o.id); close(); }} aria-pressed={o.id === value}
              className="flex h-11 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]">
              {o.label}
              {o.id === value && <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}

// Activity: the things you marked done or skipped, across every tab. Done is final; skipped can come back.
// Tap a row to open the thing; changes made there (like Restore) come back as a new version and reload the list.
function Activity({ onOpen, version }: { onOpen: (id: string) => void; version: number }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState('');
  const [type, setType] = useState<string>('all');
  const [status, setStatus] = useState<'both' | 'done' | 'dismissed' | 'library'>('both');
  // Things moved to the Design Library come back with their own status so the row can say so.
  const load = () => Promise.all([api.activity('done'), api.activity('dismissed'), api.activity('library').catch(() => ({ items: [] as Item[] }))])
    .then(([d, s, l]) => setItems([...d.items, ...s.items, ...l.items.map((i) => ({ ...i, status: 'library' as const }))].sort((a, b) => (b.last_seen ?? '').localeCompare(a.last_seen ?? ''))))
    .catch((e) => setErr((e as Error).message));
  useEffect(() => { load(); }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const tabs = TABS.filter((t) => items?.some((i) => i.tab === t.id));
  const shown = (items ?? []).filter((i) => (type === 'all' || i.tab === type) && (status === 'both' || i.status === status));
  const moved = items?.some((i) => i.status === 'library') ?? false;
  return (
    <div className="flex flex-col gap-md">
      <p className="text-[var(--fg-2)]">Done and skipped things leave your Q but stay in everyone else's.</p>
      <div className="seg my-sm">
        <Pick label="Type" value={type} onChange={setType} options={[{ id: 'all', label: 'All types' }, ...tabs.map((t) => ({ id: t.id as string, label: sentence(t.many) }))]} />
        <Pick label="Status" value={status} onChange={setStatus} options={[{ id: 'both', label: moved ? 'Everything' : 'Done and skipped' }, { id: 'done', label: 'Done' }, { id: 'dismissed', label: 'Skipped' },
          ...(moved ? [{ id: 'library' as const, label: 'Moved to Design Library' }] : [])]} />
      </div>
      {err && <p role="alert">{err}</p>}
      {items === null && !err && <div role="status" aria-label="Loading" className={group}>{[0, 1, 2].map((i) => <div key={i} className={`${row} ${i ? rule : ''}`}><Skeleton className="h-4 w-2/5" /><Skeleton className="h-4 w-12" /></div>)}</div>}
      {items && shown.length === 0 && (items.length
        ? <Message seed="activity-filtered" title="Nothing matches these filters" />
        : <Message seed="activity" title="Nothing done or skipped yet">When you mark something done or skip it, it leaves your lists and shows up here.</Message>)}
      {shown.length > 0 && (
        <ul className={group}>
          {shown.map((i, n) => {
            const t = TABS.find((x) => x.id === i.tab);
            return (
              <li key={i.id} className={`flex min-h-[64px] items-center gap-md pr-lg ${n ? rule : ''}`}>
                <button onClick={() => onOpen(i.id)} aria-label={`Open ${i.title}`} className="flex min-w-0 flex-1 items-center gap-md py-sm pl-md text-left">
                <span data-page={i.tab} className="h-11 w-11 shrink-0 overflow-hidden rounded-[12px]">
                  {i.image_url ? <img src={i.image_url} alt="" className="h-11 w-11 object-cover" /> : <Pattern tab={i.tab} kind={i.kind} title={i.title} className="h-11 w-11 bg-[var(--ground)]" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate">{i.title}</span>
                  <span className="truncate text-sm text-[var(--fg-2)]">{sentence(t?.one ?? 'thing')} · {i.status === 'done' ? 'Done' : i.status === 'library' ? (i.in_library ? 'In Design Library' : i.library?.status === 'removed' ? 'Deleted from Design Library' : 'Going to Design Library') : 'Skipped'}</span></span>
                </button>
                {i.status === 'dismissed' ? <button onClick={() => api.setStatus(i.id, 'to_do').then(load)} className={rowAction}>Restore</button> : chevron}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ProfileTab({ first, last, setFirst, setLast, changed, save, msg, email, onSignOut, onInvites }: {
  first: string; last: string; setFirst: (v: string) => void; setLast: (v: string) => void; changed: boolean;
  save: (e: React.FormEvent) => void; msg: string; email: string; onSignOut: () => void; onInvites?: () => void;
}) {
  const [me, setMe] = useState<Me | null>(null);
  const [adding, setAdding] = useState(false);
  const [place, setPlace] = useState({ label: '', address: '' });
  const [note, setNote] = useState('');
  const load = () => { account.me().then(setMe).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const initials = ((first[0] ?? '') + (last[0] ?? '')).toUpperCase() || email[0]?.toUpperCase();

  async function addHome(e: React.FormEvent) {
    e.preventDefault();
    setNote('Looking it up…');
    const at = await geocode(place.address).catch(() => null);
    if (!at) { setNote(`Couldn't find "${place.address}". Try a town and state.`); return; }
    await account.addHome(place.label, place.address, at); setNote(''); setAdding(false); setPlace({ label: '', address: '' }); load();
  }

  return (
    <div className="flex flex-col gap-xl pt-sm">
      <div className="flex items-center gap-lg">
        <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-2xl font-medium text-[var(--ground)]">{initials}</span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[28px] leading-tight font-light tracking-[-0.5px]">{[first, last].filter(Boolean).join(' ')}</span>
          <span className="truncate text-[var(--fg-2)]">{email}</span>
        </span>
      </div>

      <form onSubmit={save} className="flex flex-col gap-sm">
        <h3 className={heading}>Name</h3>
        <div className={group}>
          <label className={row}><span className="text-[var(--fg-2)]">First</span>
            <input required value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" className="min-w-0 flex-1 bg-transparent text-right outline-none" /></label>
          <label className={`${row} ${rule}`}><span className="text-[var(--fg-2)]">Last</span>
            <input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" className="min-w-0 flex-1 bg-transparent text-right outline-none" /></label>
        </div>
        <p className="px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]">{msg || 'Your first name is how people in your shared Qs see what you share.'}</p>
        {changed && <button className="h-12 rounded-full bg-[var(--fg)] font-medium text-[var(--ground)]">Save name</button>}
      </form>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Homes</h3>
        <ul className={group}>
          {me?.homes.map((h, i) => (
            <li key={h.id} className={`${row} ${i ? rule : ''}`}>
              <span>{h.label}</span>
              <button onClick={() => account.removeHome(h.id).then(load)} aria-label={`Remove ${h.label}`} className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--fg-2)]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
              </button>
            </li>
          ))}
          <li className={me?.homes.length ? rule : ''}>
            {adding ? (
              <form onSubmit={addHome} className="flex flex-col">
                <input autoFocus required value={place.label} onChange={(e) => setPlace({ ...place, label: e.target.value })} placeholder="Name, like Tahoe" className={`${row} bg-transparent outline-none placeholder:text-[var(--fg-2)]`} />
                <div className={`${row} ${rule}`}>
                  <input required value={place.address} onChange={(e) => setPlace({ ...place, address: e.target.value })} placeholder="Town or address" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--fg-2)]" />
                  <button className={rowAction}>Add</button>
                </div>
              </form>
            ) : (
              <button onClick={() => setAdding(true)} className={`${row} w-full font-medium text-[var(--label)]`}>
                <span className="flex items-center gap-sm"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>Add a home</span>
              </button>
            )}
          </li>
        </ul>
        <p className="px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]">{note || `Places within ${me?.member.local_miles ?? 100} miles of a home show in Places.`}</p>
      </div>

      {onInvites && (
        <div className="flex flex-col gap-sm">
          <h3 className={heading}>Admin</h3>
          <button onClick={onInvites} className={`${group} ${row} w-full flex-row text-left`}><span>Invite friends</span>{chevron}</button>
          <p className="px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]">Send friends a key to start their own Q. Only you see this.</p>
        </div>
      )}

      <YourData />

      <button onClick={onSignOut} className="h-14 rounded-full font-medium ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]">Sign out</button>
    </div>
  );
}
