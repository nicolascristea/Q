import { useEffect, useState } from 'react';
import { account } from '../lib/api';
import { Homes } from './Homes';
import { Services } from './Services';
import { SendToQ } from './SendToQ';

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
const field = 'h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]';

// Profile: everything about you and this account. Sharing with people lives on the Groups page.
export function Profile({ name, email, onSaved, onSignOut }: {
  name: { first: string; last: string }; email: string; onSaved: () => void; onSignOut: () => void;
}) {
  const [first, setFirst] = useState(name.first);
  const [last, setLast] = useState(name.last);
  const [msg, setMsg] = useState('');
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
      <section className="flex max-w-[450px] flex-col gap-lg">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Profile</h2>
        <form onSubmit={save} className="flex flex-col gap-sm">
          <p className="text-[var(--fg-2)]">Your first name is how people in your groups see what you share.</p>
          <label htmlFor="first-name" className={label}>First name</label>
          <input id="first-name" required value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" className={field} />
          <label htmlFor="last-name" className={label}>Last name</label>
          <input id="last-name" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" className={field} />
          {changed && <button className="h-10 rounded-sm bg-[var(--fg)] font-medium text-[var(--ground)]">Save name</button>}
          {msg && <p role="status" className="text-sm">{msg}</p>}
        </form>
        <div className="flex flex-col gap-xs">
          <span className={label}>Signed in as</span>
          <span className="break-all">{email}</span>
          <button onClick={onSignOut} className="self-start text-sm text-[var(--fg-2)] underline underline-offset-4">Sign out</button>
        </div>
      </section>
      <Homes />
      <SendToQ />
      <Services />
    </>
  );
}
