import { QMark } from './Logo';
import { useEffect, useState } from 'react';
import { API_BASE, inputs, type Token } from '../lib/api';

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';

// iPhone: Safari can't add a website to the share sheet, so a "Send to Q" Shortcut does it with a personal token.
export function SendToQ() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [fresh, setFresh] = useState('');
  const [msg, setMsg] = useState('');
  const load = () => inputs.tokens().then((r) => setTokens(r.tokens)).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);

  async function make() {
    try { const t = await inputs.newToken('Send to Q'); setFresh(t.token); load(); }
    catch (e) { setMsg((e as Error).message); }
  }

  return (
    <section className="flex max-w-[600px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Add from your phone</h2>
      <div className="flex flex-col gap-sm">
        <h3 className={label}>Any phone</h3>
        <p>Open q.selflux.com and add it to your home screen (Share, then Add to Home Screen). The Add button takes screenshots and links.</p>
      </div>
      <div className="flex flex-col gap-sm">
        <h3 className={label}>Android</h3>
        <p>Once <QMark /> is on your home screen, it shows up when you tap Share in Photos, Maps or any app.</p>
      </div>
      <div className="flex flex-col gap-sm">
        <h3 className={label}>iPhone share sheet</h3>
        <p>Install the Send to <QMark /> Shortcut, then paste a personal key when it asks. Make your key here. It's shown once, so copy it straight away.</p>
        {fresh ? (
          <div className="flex flex-col gap-xs rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
            <code className="font-mono break-all select-all">{fresh}</code>
            <button onClick={() => navigator.clipboard?.writeText(fresh).then(() => setMsg('Copied.'))}
              className="self-start text-sm underline underline-offset-4">Copy key</button>
          </div>
        ) : (
          <button onClick={make} className="h-10 self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]">Make a key</button>
        )}
        {tokens.length > 0 && (
          <ul className="flex flex-col gap-xs">
            {tokens.map((t) => (
              <li key={t.id} className="flex items-center justify-between text-sm">
                <span>{t.name} · made {new Date(t.created_at).toLocaleDateString()}{t.last_used_at ? ` · last used ${new Date(t.last_used_at).toLocaleDateString()}` : ''}</span>
                <button onClick={() => inputs.revokeToken(t.id).then(load)} className="text-[var(--fg-2)] underline underline-offset-4">Turn off</button>
              </li>
            ))}
          </ul>
        )}
        <details className="text-sm text-[var(--fg-2)]">
          <summary className="cursor-pointer">Build the Shortcut yourself</summary>
          <ol className="mt-sm flex list-decimal flex-col gap-xs pl-lg">
            <li>New Shortcut named Send to <QMark />. In its details, turn on Show in Share Sheet and accept Images and URLs.</li>
            <li>Add Get Type of Shortcut Input, then If Type is URL.</li>
            <li>In the If branch: Get Contents of URL, method POST, URL <code className="break-all">{API_BASE}/captures</code>, header Authorization = Bearer and your key, body Form with a Text field named text set to Shortcut Input.</li>
            <li>In Otherwise: the same, but a File field named file set to Shortcut Input.</li>
            <li>End with Show Notification "Sent to <QMark />".</li>
          </ol>
        </details>
      </div>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>
  );
}
