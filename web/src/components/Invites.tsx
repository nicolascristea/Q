import { useEffect, useState } from 'react';
import { admin, type AccessRequest, type Invite } from '../lib/api';
import { group, heading, note, row, rowAction, rule, Skeleton, useToast } from './ui';

const input = 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--fg-2)]';
const dim = 'text-[var(--fg-2)]';
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function statusOf(i: Invite): { text: string; open: boolean } {
  if (i.used_at) return { text: `Joined ${day(i.used_at)}${i.used_by_name ? ` as ${i.used_by_name}` : ''}`, open: false };
  if (new Date(i.expires_at) < new Date()) return { text: `Ended ${day(i.expires_at)}, never used`, open: true };
  const how = i.sent_at ? `Sent ${day(i.sent_at)}` : `Made ${day(i.created_at)}, not emailed`;
  return { text: `${how} · ${i.key} · ends ${day(i.expires_at)}`, open: true };
}

async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

// Invite friends: admins email a one-use key that opens a Q. Only admins reach this page (the API refuses everyone else).
export function Invites() {
  const [data, setData] = useState<Awaited<ReturnType<typeof admin.invites>> | null>(null);
  const [form, setForm] = useState({ email: '', name: '', note: '', group_id: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [opened, setOpened] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [toastEl, toast] = useToast();
  const [list, setList] = useState<'invites' | 'requests'>('invites');

  const load = () => admin.invites().then(setData).catch((e) => setMsg((e as Error).message));
  useEffect(() => { load(); }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email.trim()) return;
    setBusy(true); setMsg('');
    try {
      const r = await admin.invite({ email: form.email.trim(), name: form.name, note: form.note, group_id: form.group_id || null });
      const copied = await copy(r.invite.link);
      setMsg(r.sent
        ? `Sent to ${r.invite.email}.${copied ? ' The link is copied too, if you\'d rather text it.' : ''}`
        : `Made a key for ${r.invite.email}, but ${r.send_error ?? 'Q can\'t send email yet.'}${copied ? ' The link is copied, so send it yourself.' : ' Tap the invite below to copy its link and send it yourself.'}`);
      setForm({ email: '', name: '', note: '', group_id: form.group_id });
      await load();
    } catch (err) { setMsg((err as Error).message); await load(); }
    setBusy(false);
  }

  async function act(fn: () => Promise<unknown>, done: string) {
    try { await fn(); toast(done); await load(); } catch (e) { toast((e as Error).message); }
    setConfirming(null); setOpened(null);
  }

  const invites = data?.invites ?? [];
  const joined = invites.filter((i) => i.used_at).length;
  const pickPrefill = (r: AccessRequest) => { setForm({ ...form, email: r.email }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <section className="mx-auto flex w-full max-w-[560px] flex-col gap-xl">
      <div className="flex flex-col gap-sm">
        <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Invite friends</h2>
        <p className={dim}>Each invite carries its own key. It works once, for 30 days, with any email they sign in with. Only you see this page.</p>
      </div>

      <form onSubmit={send} className="flex flex-col gap-sm">
        <h3 className={heading}>Send an invite</h3>
        <div className={group}>
          <label className={row}><input aria-label="Email" type="email" inputMode="email" required autoComplete="off" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className={input} /></label>
          <label className={`${row} ${rule}`}><input aria-label="Name" value={form.name} maxLength={60}
            onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name (optional)" className={input} /></label>
          <label className={`${row} ${rule} py-sm`}><textarea aria-label="A line from you" rows={2} maxLength={280} value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="A line from you (optional)" className={`${input} resize-none py-xs`} /></label>
          {!!data?.groups.length && (
            <label className={`${row} ${rule}`}>
              <span className={dim}>Also add to</span>
              <select value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value })}
                className="min-w-0 bg-transparent text-right font-medium outline-none">
                <option value="">No shared Q</option>
                {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </label>
          )}
        </div>
        <button disabled={busy} className="h-14 rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)] transition-opacity duration-200 disabled:opacity-60">
          {busy ? 'Sending…' : 'Send invite'}
        </button>
        {msg ? <p role="status" className="px-lg text-sm">{msg}</p>
          : data && !data.email_ready && <p className={note}>Q can't send email yet, so each invite makes a link for you to send yourself.</p>}
      </form>

      <div className="flex flex-col gap-sm">
        <div role="tablist" aria-label="Lists" className="seg">
          {([['invites', 'Invites', invites.length], ['requests', 'Asked to join', data?.requests.length ?? 0]] as const).map(([id, label, n]) => (
            <button key={id} role="tab" aria-selected={list === id} onClick={() => setList(id)}
              className={`h-11 rounded-full text-sm font-medium transition-colors duration-200 ${list === id ? 'bg-[var(--fg)] text-[var(--ground)]' : ''}`}>
              {label}{n ? ` · ${n}` : ''}
            </button>
          ))}
        </div>
        {list === 'invites' && <>
        {invites.length > 0 && <p className={`px-lg pt-xs text-sm ${dim}`}>{joined} of {invites.length} joined</p>}
        {data === null && !msg && <div role="status" aria-label="Loading" className={group}>{[0, 1, 2].map((i) => <div key={i} className={`${row} ${i ? rule : ''}`}><Skeleton className="h-4 w-2/5" /><Skeleton className="h-4 w-12" /></div>)}</div>}
        {data && invites.length === 0 && <p className={note}>No invites yet.</p>}
        {invites.length > 0 && (
          <ul className={group}>
            {invites.map((i, n) => {
              const s = statusOf(i);
              const isOpen = opened === i.id;
              return (
                <li key={i.id} className={n ? rule : ''}>
                  <button onClick={() => setOpened(isOpen ? null : i.id)} aria-expanded={isOpen} disabled={!s.open}
                    className={`${row} w-full py-sm text-left`}>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">{i.name ? `${i.name} · ${i.email}` : i.email}</span>
                      <span className={`text-sm ${dim}`}>{s.text}{i.group_name ? ` · ${i.group_name}` : ''}</span>
                    </span>
                  </button>
                  {isOpen && (
                    <div className="flex flex-wrap gap-lg px-lg pb-md">
                      <button className={rowAction} onClick={async () => toast(await copy(i.link) ? 'Link copied' : i.link)}>Copy link</button>
                      <button className={rowAction} onClick={() => act(() => admin.resend(i.id).then((r) => { if (!r.sent) throw new Error(`${r.send_error ?? 'Q can\'t send email yet.'} Copy the link instead.`); }), `Sent again to ${i.email}`)}>
                        {new Date(i.expires_at) < new Date() ? 'Send again' : 'Resend'}
                      </button>
                      <button className={rowAction} onClick={() => (confirming === i.id ? act(() => admin.cancel(i.id), 'Invite cancelled') : setConfirming(i.id))}>
                        {confirming === i.id ? 'Tap to cancel it' : 'Cancel invite'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {invites.some((i) => !i.used_at) && <p className={note}>Tap an invite to copy its link, send it again or cancel it. Sending again gives it another 30 days.</p>}
        </>}
        {list === 'requests' && data && (data.requests.length === 0
          ? <p className={note}>Nobody's asking right now. Request access on the sign-in page lands here.</p>
          : <>
          <ul className={group}>
            {data.requests.map((r, n) => (
              <li key={r.id} className={`${row} py-sm ${n ? rule : ''}`}>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{r.email}</span>
                  <span className={`text-sm ${dim}`}>From the sign-in page, {day(r.created_at)}</span>
                </span>
                <span className="flex shrink-0 gap-md">
                  <button className={`${rowAction} text-[var(--fg-2)]`} onClick={() => act(() => admin.dismiss(r.id), 'Dismissed')}>Dismiss</button>
                  <button className={rowAction} onClick={() => { pickPrefill(r); setList('invites'); }}>Invite</button>
                </span>
              </li>
            ))}
          </ul>
            <p className={note}>Invite fills in their email above. Dismiss takes them off the list without telling them.</p>
          </>)}
      </div>
      {toastEl}
    </section>
  );
}
