import { useEffect, useState } from 'react';
import { account, groups as groupsApi, type Group } from '../lib/api';

// Settings section: the groups you're in, who's in them, and who's invited but hasn't signed in yet.
export function Groups() {
  const [list, setList] = useState<Group[] | null>(null);
  const [msg, setMsg] = useState('');
  const [sharing, setSharing] = useState<string | null | undefined>(undefined);
  useEffect(() => { groupsApi.list().then((r) => setList(r.groups)).catch((e) => setMsg(e.message)); }, []);
  useEffect(() => { account.me().then((m) => setSharing(m.member.share_group_id ?? null)).catch(() => setSharing(null)); }, []);

  async function choose(groupId: string | null) {
    const before = sharing;
    setSharing(groupId);
    try { await account.setSharing(groupId); } catch (e) { setSharing(before); setMsg((e as Error).message); }
  }

  return (
    <section className="flex max-w-[450px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Groups</h2>
      <p className="text-[var(--fg-2)]">
        Anything someone shares with a group shows in everyone's pile, marked with who shared it. Open an item and tap Share to add it.
      </p>
      {list && list.length === 0 && <p className="text-[var(--fg-2)]">You're not in a group yet.</p>}
      {list && list.length > 0 && sharing !== undefined && (
        <div className="flex flex-col gap-sm">
          <span id="share-default" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Share my new catches with</span>
          <div role="group" aria-labelledby="share-default" className="flex flex-wrap gap-sm">
            {[...list.map((g) => ({ id: g.id as string | null, name: g.name })), { id: null, name: 'Nobody' }].map((o) => (
              <button key={o.id ?? 'none'} onClick={() => choose(o.id)} aria-pressed={sharing === o.id}
                className={`h-9 rounded-sm px-md text-sm ${sharing === o.id ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`}>
                {o.name}
              </button>
            ))}
          </div>
          <p className="text-sm text-[var(--fg-2)]">
            {sharing ? 'Anything Q reads from your screenshots is shared automatically. To keep one to yourself, open it and tap Shared to make it private.' : 'Nothing is shared unless you share it yourself.'}
          </p>
        </div>
      )}
      {list?.map((g) => (
        <div key={g.id} className="flex flex-col gap-sm rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
          <div className="flex items-baseline justify-between gap-md">
            <h3 className="text-xl">{g.name}</h3>
            <span className="text-sm text-[var(--fg-2)]">{g.shared} shared</span>
          </div>
          <ul className="flex flex-col gap-xs">
            {g.members.map((m, i) => (
              <li key={i}>{m.name}{m.me ? ' (you)' : ''}{m.role === 'owner' ? <span className="text-sm text-[var(--fg-2)]"> · owner</span> : null}</li>
            ))}
            {g.invited?.map((e) => <li key={e} className="text-[var(--fg-2)]">{e} · invited, not signed in yet</li>)}
          </ul>
        </div>
      ))}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>
  );
}
