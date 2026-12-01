import { useEffect, useState } from 'react';
import { account, groups as groupsApi, type Group } from '../lib/api';
import { supabase } from '../lib/supabase';
import { QMark } from './Logo';
import { ConfirmSheet } from './edge/ConfirmSheet';
import { group, heading, note, pillField, pillInput, row, rowAction, rule } from './ui';

// Account › Profile › Your data: download your Q as a CSV, and delete your account (the App Store requires it in the app).
// Deleting asks in a sheet that says what happens to each shared Q, and wants DELETE typed first.
export function YourData() {
  const [busy, setBusy] = useState<'csv' | 'delete' | null>(null);
  const [msg, setMsg] = useState('');
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  useEffect(() => { if (asking) groupsApi.list().then((r) => setGroups(r.groups)).catch(() => {}); }, [asking]);

  async function download() {
    setBusy('csv'); setMsg('');
    try {
      const { filename, csv } = await account.exportCsv();
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: filename });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) { setMsg(`Couldn't make the CSV: ${(e as Error).message}`); }
    setBusy(null);
  }
  async function remove() {
    setBusy('delete'); setMsg('');
    try {
      await account.deleteAccount();
      await supabase.auth.signOut({ scope: 'local' });
      location.replace('/');
    } catch (e) { setMsg((e as Error).message); setBusy(null); setAsking(false); }
  }

  // What happens to each shared Q: one you own passes to whoever joined next, or goes if you're alone in it.
  const owned = groups.filter((g) => g.role === 'owner');
  const joined = groups.filter((g) => g.role !== 'owner');
  const nextOwner = (g: Group) => g.members.find((m) => !m.me)?.name.split(' ')[0];
  const close = () => { setAsking(false); setTyped(''); };

  return (
    <div className="flex flex-col gap-sm">
      <h3 className={heading}>Your data</h3>
      <div className={group}>
        <button onClick={download} disabled={busy !== null} className={`${row} w-full text-left`}>
          <span>Download your <QMark /></span><span className={rowAction}>{busy === 'csv' ? 'Making…' : 'CSV'}</span>
        </button>
        <button onClick={() => setAsking(true)} disabled={busy !== null} className={`${row} ${rule} w-full text-left`}>Delete account</button>
      </div>
      {msg && <p role="alert" className={note}>{msg}</p>}

      {asking && (
        <ConfirmSheet title="Delete your Q account?" actions={[
          { label: busy === 'delete' ? 'Deleting…' : 'Delete my account', kind: 'primary', disabled: typed.trim() !== 'DELETE' || busy !== null, onClick: remove },
          { label: 'Download a CSV first', onClick: download, disabled: busy !== null },
          { label: 'Cancel', kind: 'quiet', onClick: close },
        ]}>
          <p>Your <QMark />, your notes, tags, homes, screenshots and sign-in go for good.</p>
          <p>The CSV has one row per thing: title, tab, type, status, tags, notes, links, address and the Qs you shared it in.</p>
          {(owned.length > 0 || joined.length > 0) && (
            <p>
              {owned.map((g) => <span key={g.id}>{g.name} <QMark /> {nextOwner(g) ? `passes to ${nextOwner(g)}. ` : 'goes too, as nobody else is in it. '}</span>)}
              {joined.length > 0 && <>What you shared in {joined.map((g, i) => <span key={g.id}>{i > 0 && (i === joined.length - 1 ? ' and ' : ', ')}{g.name} <QMark /></span>)} leaves {joined.length === 1 ? 'it' : 'them'}.</>}
            </p>
          )}
          <label className={`${pillField} h-14`}>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false}
              aria-label="Type DELETE to confirm" placeholder="Type DELETE to confirm" className={`${pillInput} text-base`} />
          </label>
        </ConfirmSheet>
      )}
    </div>
  );
}
