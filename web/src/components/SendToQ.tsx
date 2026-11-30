import { QMark } from './Logo';
import { EMAIL_IN } from './Help';
import { useEffect, useState } from 'react';
import { API_BASE, inputs, type Token } from '../lib/api';

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';

// iPhone: Safari can't add a website to the share sheet, so a "Send to Q" Shortcut emails it to Q.
// A personal token (key) is the advanced route, for a Shortcut that posts to /captures directly.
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
        <p>iPhone doesn't let websites into the Share menu, so make a one-action Send to <QMark /> shortcut that emails what you share to <code className="font-mono select-all">{EMAIL_IN}</code>.</p>
        <ol className="flex list-decimal flex-col gap-xs pl-lg">
          <li>Open Shortcuts, tap +, and name it Send to <QMark />.</li>
          <li>Tap ⓘ, turn on Show in Share Sheet, and set it to receive only Images and URLs.</li>
          <li>Add Send Email. Recipient <code className="font-mono select-all">{EMAIL_IN}</code>, message Shortcut Input.</li>
          <li>Tap the arrow on Send Email. Set From to the address you sign in with, and turn off Show Compose Sheet.</li>
          <li>Share a photo or link and pick Send to <QMark /> to try it.</li>
        </ol>
      </div>
      <details className="flex flex-col gap-sm">
        <summary className="cursor-pointer text-sm text-[var(--fg-2)]">Advanced: send without email, using a key</summary>
        <div className="mt-sm flex flex-col gap-sm">
          <p className="text-sm">A key is a password that lets your own shortcut talk to <QMark /> directly instead of by email. It does the same job as the email shortcut above, with more setup. Treat it like a password, and turn it off here if you lose your phone.</p>
          {fresh ? (
            <div className="flex flex-col gap-xs rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
              <code className="font-mono break-all select-all">{fresh}</code>
              <button onClick={() => navigator.clipboard?.writeText(fresh).then(() => setMsg('Copied. It won\'t be shown again.'))}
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
          <ol className="flex list-decimal flex-col gap-xs pl-lg text-sm">
            <li>Tap Make a key, then Copy key. It's shown only once.</li>
            <li>In Shortcuts, make Send to <QMark /> as above (Show in Share Sheet, Images and URLs), but instead of Send Email add Get Contents of URL.</li>
            <li>Set its URL to <code className="break-all">{API_BASE}/captures</code> and tap the arrow. Method POST.</li>
            <li>Under Headers, add one: name Authorization, value the word Bearer, a space, then paste your key.</li>
            <li>Under Request Body pick Form, add a File field named file, and set it to Shortcut Input.</li>
            <li>Share a photo and pick Send to <QMark /> to try it. Links work best with the email shortcut.</li>
          </ol>
        </div>
      </details>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>
  );
}
