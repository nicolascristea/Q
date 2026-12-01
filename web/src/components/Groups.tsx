import { useEffect, useState } from 'react';
import { account, groups as groupsApi, type Group } from '../lib/api';

import { group, row, rule, heading } from './Profile';

const note = 'px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]';
const pill = 'h-10 shrink-0 rounded-full px-md text-sm font-medium';
const ghost = `${pill} ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]`;
const solid = `${pill} bg-[var(--fg)] text-[var(--ground)]`;
const input = 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--fg-2)]';
const tick = <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0 text-[var(--label)]"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// Shared Qs: the Qs you keep with other people, who's in them, and (for the owner) inviting and removing people.
// Same grouped rows and checks as Account.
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
    <section className="mx-auto flex w-full max-w-[560px] flex-col gap-xl">
      <div className="flex flex-col gap-sm">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Shared Qs</h2>
        <p className="text-[var(--fg-2)]">Keep a Q with family or friends. Whatever goes in it shows in everyone's Q, with who added it.</p>
      </div>

      {list && list.length > 0 && sharing !== undefined && (
        <div className="flex flex-col gap-sm">
          <h3 id="share-default" className={heading}>Share what I add with</h3>
          <div role="radiogroup" aria-labelledby="share-default" className={group}>
            {[...list.map((g) => ({ id: g.id as string | null, name: g.name })), { id: null, name: 'Just my Q' }].map((o, i) => (
              <button key={o.id ?? 'none'} role="radio" aria-checked={sharing === o.id} onClick={() => choose(o.id)} className={`${row} w-full text-left ${i ? rule : ''}`}>
                <span>{o.name}</span>{sharing === o.id && tick}
              </button>
            ))}
          </div>
          <p className={note}>{sharing ? 'Everything you add is shared automatically. To keep one thing to yourself, open it and untick the Q.' : 'Nothing is shared unless you share it yourself.'}</p>
        </div>
      )}

      {list === null && !msg && <p className="text-[var(--fg-2)]">Loading…</p>}
      {list && list.length === 0 && <p className="text-[var(--fg-2)]">You're not in a shared Q yet. Start one below for your family or friends.</p>}

      {list?.map((g) => {
        const owner = g.role === 'owner';
        return (
          <div key={g.id} className="flex flex-col gap-sm">
            <div className="flex items-baseline justify-between gap-md px-lg">
              <h3 className="text-xl">{g.name}</h3>
              <span className="text-sm text-[var(--fg-2)]">{g.shared} {g.shared === 1 ? 'thing' : 'things'}</span>
            </div>
            <ul className={group}>
              {g.members.map((m, i) => {
                const key = `rm:${g.id}:${m.user_id}`;
                return (
                  <li key={m.user_id} className={`${row} ${i ? rule : ''}`}>
                    <span className="min-w-0 truncate">{m.name}{(m.me || m.role === 'owner') && <span className="text-[var(--fg-2)]"> · {[m.me && 'you', m.role === 'owner' && 'owner'].filter(Boolean).join(', ')}</span>}</span>
                    {owner && m.role !== 'owner' && (
                      <button className={confirming === key ? solid : ghost} onClick={twoTap(key, () => run(() => groupsApi.remove(g.id, m.user_id), `Removed ${m.name} from ${g.name}.`))}>
                        {confirming === key ? 'Remove' : 'Remove…'}
                      </button>
                    )}
                  </li>
                );
              })}
              {g.invited?.map((e) => (
                <li key={e} className={`${row} ${rule}`}>
                  <span className="min-w-0 truncate text-[var(--fg-2)]">{e} · invited</span>
                  <button className={ghost} onClick={() => run(() => groupsApi.uninvite(g.id, e))}>Cancel</button>
                </li>
              ))}
              <li className={rule}>
                {owner ? (
                  <form className={`${row} pr-[8px]`} onSubmit={(ev) => {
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
                    <input id={`invite-${g.id}`} aria-label={`Invite friends to ${g.name}`} type="email" inputMode="email" autoComplete="off" value={emails[g.id] ?? ''}
                      onChange={(ev) => setEmails({ ...emails, [g.id]: ev.target.value })} placeholder="Invite by email" className={input} />
                    <button className={solid}>Invite</button>
                  </form>
                ) : (
                  <button className={`${row} w-full text-left text-[var(--fg-2)]`} onClick={twoTap(`leave:${g.id}`, () => run(() => groupsApi.leave(g.id), `You left ${g.name}.`))}>
                    {confirming === `leave:${g.id}` ? <span className="font-medium text-[var(--fg)]">Tap again to leave {g.name}</span> : `Leave ${g.name}`}
                  </button>
                )}
              </li>
            </ul>
          </div>
        );
      })}

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Start a shared Q</h3>
        <form className={`${group} ${row} flex-row pr-[8px]`} onSubmit={(ev) => {
          ev.preventDefault();
          if (newName.trim()) run(async () => { await groupsApi.create(newName.trim()); setNewName(''); }, `Started ${newName.trim()}. Invite friends to it above.`);
        }}>
          <input id="new-group" aria-label="Name" value={newName} onChange={(ev) => setNewName(ev.target.value)} placeholder="Ski crew Q" className={input} />
          <button className={solid}>Start</button>
        </form>
        <p className={note}>The people you invite get their own Q too. Q doesn't send emails, so tell them yourself.</p>
      </div>

      {msg && <p role="status" className="px-lg text-sm">{msg}</p>}
      {tell && (
        <a className={`self-start ${ghost} flex items-center`}
          href={`mailto:${encodeURIComponent(tell.email)}?subject=${encodeURIComponent('Join my Q')}&body=${encodeURIComponent(`I've invited you to share my Q in "${tell.group}". Q is a queue of things to read, watch, listen to and visit. Sign in at https://q.selflux.com/invite/ with this email address (${tell.email}) and you'll get a code. You'll have your own Q, and see what the group adds.`)}`}>
          Tell {tell.email} by email
        </a>
      )}
    </section>
  );
}
