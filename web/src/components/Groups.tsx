import { useEffect, useState } from 'react';
import { account, groups as groupsApi, type Group } from '../lib/api';

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
const field = 'h-10 min-w-0 flex-1 rounded-sm bg-[var(--ground)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]';
const quiet = 'text-sm text-[var(--fg-2)] underline underline-offset-4';

// Groups page: your groups, who's in them, and (for the owner) inviting and removing people.
export function Groups() {
  const [list, setList] = useState<Group[] | null>(null);
  const [msg, setMsg] = useState('');
  const [sharing, setSharing] = useState<string | null | undefined>(undefined);
  const [newName, setNewName] = useState('');
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<string | null>(null);
  const [tell, setTell] = useState<{ email: string; group: string } | null>(null);

  const load = () => groupsApi.list().then((r) => setList(r.groups)).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => { account.me().then((m) => setSharing(m.member.share_group_id ?? null)).catch(() => setSharing(null)); }, []);

  async function run(fn: () => Promise<unknown>, done?: string) {
    setMsg('');
    setTell(null);
    try { await fn(); if (done) setMsg(done); await load(); } catch (e) { setMsg((e as Error).message); }
    setConfirming(null);
  }
  async function choose(groupId: string | null) {
    const before = sharing;
    setSharing(groupId);
    try { await account.setSharing(groupId); } catch (e) { setSharing(before); setMsg((e as Error).message); }
  }
  // Remove and Leave ask for a second tap rather than a browser dialog.
  const twoTap = (key: string, fn: () => void) => () => (confirming === key ? fn() : setConfirming(key));

  return (
    <section className="flex max-w-[450px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Groups</h2>
      <p className="text-[var(--fg-2)]">
        Share your Q with a group, and see what they add to theirs. Anything shared shows in everyone's Q, marked with who added it. Open a thing to share it or keep it private. To invite friends to your Q, make a group and add their email: they get their own Q too.
      </p>

      {list && list.length > 0 && sharing !== undefined && (
        <div className="flex flex-col gap-sm">
          <span id="share-default" className={label}>Share my Q with</span>
          <div role="group" aria-labelledby="share-default" className="flex flex-wrap gap-sm">
            {[...list.map((g) => ({ id: g.id as string | null, name: g.name })), { id: null, name: 'Nobody' }].map((o) => (
              <button key={o.id ?? 'none'} onClick={() => choose(o.id)} aria-pressed={sharing === o.id}
                className={`h-9 rounded-sm px-md text-sm ${sharing === o.id ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
                {o.name}
              </button>
            ))}
          </div>
          <p className="text-sm text-[var(--fg-2)]">
            {sharing ? 'Everything you add is shared automatically. To keep one to yourself, open it and tap Shared.' : 'Nothing is shared unless you share it yourself.'}
          </p>
        </div>
      )}

      {list && list.length === 0 && <p className="text-[var(--fg-2)]">You're not in a group yet. Make one to share your Q with friends.</p>}
      {list?.map((g) => {
        const owner = g.role === 'owner';
        return (
          <div key={g.id} className="flex flex-col gap-md rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
            <div className="flex items-baseline justify-between gap-md">
              <h3 className="text-xl">{g.name}</h3>
              <span className="text-sm text-[var(--fg-2)]">{g.shared} shared</span>
            </div>
            <ul className="flex flex-col gap-xs">
              {g.members.map((m) => (
                <li key={m.user_id} className="flex items-baseline justify-between gap-md">
                  <span>{m.name}{m.me ? ' (you)' : ''}{m.role === 'owner' && <span className="text-sm text-[var(--fg-2)]"> · owner</span>}</span>
                  {owner && m.role !== 'owner' && (
                    <button className={quiet} onClick={twoTap(`rm:${g.id}:${m.user_id}`, () => run(() => groupsApi.remove(g.id, m.user_id), `Removed ${m.name} from ${g.name}.`))}>
                      {confirming === `rm:${g.id}:${m.user_id}` ? 'Tap again to remove' : 'Remove'}
                    </button>
                  )}
                </li>
              ))}
              {g.invited?.map((e) => (
                <li key={e} className="flex items-baseline justify-between gap-md text-[var(--fg-2)]">
                  <span className="min-w-0 truncate">{e} · invited</span>
                  <button className={quiet} onClick={() => run(() => groupsApi.uninvite(g.id, e))}>Cancel</button>
                </li>
              ))}
            </ul>
            {owner ? (
              <form className="flex flex-col gap-xs" onSubmit={(ev) => {
                ev.preventDefault();
                const email = (emails[g.id] ?? '').trim();
                if (!email) return;
                run(async () => {
                  const r = await groupsApi.invite(g.id, email);
                  setEmails({ ...emails, [g.id]: '' });
                  if (r.status === 'added') setMsg(`${email} already has a Q, so they're in ${g.name} now.`);
                  else { setMsg(`Invited ${email}. They can sign in at q.selflux.com with that address.`); setTell({ email, group: g.name }); }
                });
              }}>
                <label htmlFor={`invite-${g.id}`} className={label}>Invite friends to your Q</label>
                <div className="flex gap-sm">
                  <input id={`invite-${g.id}`} type="email" inputMode="email" autoComplete="off" value={emails[g.id] ?? ''}
                    onChange={(ev) => setEmails({ ...emails, [g.id]: ev.target.value })} placeholder="name@example.com" className={field} />
                  <button className="h-10 shrink-0 rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]">Invite</button>
                </div>
              </form>
            ) : (
              <button className={`self-start ${quiet}`} onClick={twoTap(`leave:${g.id}`, () => run(() => groupsApi.leave(g.id), `You left ${g.name}.`))}>
                {confirming === `leave:${g.id}` ? 'Tap again to leave' : `Leave ${g.name}`}
              </button>
            )}
          </div>
        );
      })}

      <form className="flex flex-col gap-xs" onSubmit={(ev) => {
        ev.preventDefault();
        if (newName.trim()) run(async () => { await groupsApi.create(newName.trim()); setNewName(''); }, `Made ${newName.trim()}. Invite friends to it above.`);
      }}>
        <label htmlFor="new-group" className={label}>New group</label>
        <div className="flex gap-sm">
          <input id="new-group" value={newName} onChange={(ev) => setNewName(ev.target.value)} placeholder="Ski crew"
            className={field.replace('bg-[var(--ground)]', 'bg-[var(--panel)]')} />
          <button className="h-10 shrink-0 rounded-sm px-md ring-1 ring-[var(--fg-2)]">Make group</button>
        </div>
      </form>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      {tell && (
        <a className={`self-start ${quiet}`}
          href={`mailto:${encodeURIComponent(tell.email)}?subject=${encodeURIComponent('Join my Q')}&body=${encodeURIComponent(`I've invited you to share my Q in "${tell.group}". Q is a queue of things to read, watch, listen to and visit. Sign in at https://q.selflux.com/invite/ with this email address (${tell.email}) and you'll get a code. You'll have your own Q, and see what the group adds.`)}`}>
          Tell {tell.email} by email
        </a>
      )}
    </section>
  );
}
