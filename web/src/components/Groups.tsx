import { useEffect, useState } from 'react';
import { groups as groupsApi, type Group } from '../lib/api';

// Settings section: the groups you're in, who's in them, and who's invited but hasn't signed in yet.
export function Groups() {
  const [list, setList] = useState<Group[] | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { groupsApi.list().then((r) => setList(r.groups)).catch((e) => setMsg(e.message)); }, []);

  return (
    <section className="flex max-w-[450px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Groups</h2>
      <p className="text-[var(--fg-2)]">
        Anything someone shares with a group shows in everyone's pile, marked with who shared it. Open an item and tap Share to add it.
      </p>
      {list && list.length === 0 && <p className="text-[var(--fg-2)]">You're not in a group yet.</p>}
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
