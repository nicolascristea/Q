import { QMark } from './Logo';
import { EMAIL_IN } from './Help';
import { useEffect, useState } from 'react';
import { inputs, type Token } from '../lib/api';

export const SHORTCUT_URL = '/send-to-q.shortcut';

// iOS Safari (and home-screen apps) can refuse navigator.clipboard, so fall back to selecting a hidden field and copying.
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  el.style.position = 'fixed';
  el.style.opacity = '0';
  el.style.fontSize = '16px'; // keeps iOS from zooming
  document.body.appendChild(el);
  el.focus();
  el.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  el.remove();
  return ok;
}

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';

// iPhone: Safari can't add a website to the share sheet, so a ready-made "Send to Q" Shortcut (public/send-to-q.shortcut,
// signed on a Mac with `shortcuts sign`) posts to /captures with a personal token it asks for on install. Email is the fallback.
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
        <p>iPhone doesn't let websites into the Share menu, so <QMark /> has a ready-made Send to <QMark /> shortcut. It needs a key: a private password that tells <QMark /> the things you send are yours.</p>
        <ol className="flex list-decimal flex-col gap-sm pl-lg">
          <li><div className="flex flex-col gap-xs">
            <span>Make your key and copy it. It's shown only once.</span>
            {fresh ? (
              <div className="flex flex-col gap-xs rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
                <code className="font-mono break-all select-all">{fresh}</code>
                <button onClick={() => copyText(fresh).then((ok) => setMsg(ok ? 'Copied. Now get the shortcut.' : 'Couldn\'t copy. Press and hold the key above, then tap Copy.'))}
                  className="h-10 self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]">Copy key</button>
              </div>
            ) : (
              <button onClick={make} className="h-10 self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]">Make a key</button>
            )}
          </div></li>
          <li><div className="flex flex-col gap-xs">
            <span>On your iPhone, get the shortcut and tap Add Shortcut. When it asks for your key, paste it.</span>
            <a href={SHORTCUT_URL} className="flex h-10 items-center self-start rounded-sm border border-[var(--fg)] px-md font-medium"><span>Get the Send to <QMark /> shortcut</span></a>
          </div></li>
          <li>In Photos, Safari or Maps, tap Share, then Send to <QMark />. The first time, tap Allow so it can reach <QMark />.</li>
        </ol>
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
        <p className="text-sm text-[var(--fg-2)]">Lost your phone? Turn its key off here, and the shortcut stops working.</p>
      </div>
      <details className="flex flex-col gap-sm">
        <summary className="cursor-pointer text-sm text-[var(--fg-2)]">No key? Use email instead</summary>
        <ol className="mt-sm flex list-decimal flex-col gap-xs pl-lg text-sm">
          <li>Open Shortcuts, tap +, and name it Send to <QMark />.</li>
          <li>Tap ⓘ, turn on Show in Share Sheet, and set it to receive only Images and URLs.</li>
          <li>Add Send Email. Recipient <code className="font-mono select-all">{EMAIL_IN}</code>, message Shortcut Input.</li>
          <li>Tap the arrow on Send Email. Set From to the address you sign in with, and turn off Show Compose Sheet.</li>
        </ol>
      </details>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>
  );
}
