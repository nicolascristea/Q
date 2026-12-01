import { QMark } from './Logo';
import { useEffect, useState } from 'react';
import { inputs, type Token } from '../lib/api';

// Both shortcuts are built by tools/build_shortcuts.py and signed on a Mac with `shortcuts sign --mode anyone`.
export const SHORTCUTS = {
  share: { name: 'Add to your Q', url: '/add-to-your-q.shortcut' },
  screenshot: { name: 'Screenshot to your Q', url: '/screenshot-to-your-q.shortcut' },
} as const;

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';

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

// Copies text that is still being fetched. Safari only allows a copy during the tap, so hand it a ClipboardItem
// holding the pending text, which keeps the tap's permission while the key is made.
async function copyPending(text: Promise<string>): Promise<boolean> {
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) throw new Error('no ClipboardItem');
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })]);
    return true;
  } catch {
    return copyText(await text);
  }
}

// iPhone: Safari can't add a website to the share sheet, so a ready-made "Add to your Q" Shortcut (public/add-to-your-q.shortcut,
// signed on a Mac with `shortcuts sign`) posts to /captures with a personal key it asks for on install.
// One tap makes the key, copies it and opens the shortcut, so the person only has to paste when Shortcuts asks.
export function GetShortcut({ which = 'share', onMade }: { which?: keyof typeof SHORTCUTS; onMade?: () => void }) {
  const { name, url } = SHORTCUTS[which];
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState('');

  function get() {
    const made = key ? Promise.resolve(key) : inputs.newToken(name).then((t) => t.token);
    const copied = copyPending(made);
    made.then(async (k) => {
      setKey(k);
      onMade?.();
      const ok = await copied;
      setMsg(ok ? 'Your key is copied.' : 'Copy your key with the button below.');
      window.location.href = url;
    }).catch((e) => setMsg((e as Error).message));
  }

  return (
    <div className="flex flex-col gap-sm">
      <button onClick={get} className="flex h-10 items-center self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]">
        <span>Get the {name.slice(0, -1)}<QMark /> shortcut</span>
      </button>
      {key && (
        <div className="flex flex-col gap-sm rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
          <p><strong className="font-medium">This is your key.</strong> {msg} When the shortcut asks for your key, paste it there.</p>
          <code className="font-mono break-all select-all">{key}</code>
          <button onClick={() => copyText(key).then((ok) => setMsg(ok ? 'Your key is copied.' : 'Press and hold the key, then tap Copy.'))}
            className="h-10 self-start rounded-sm border border-[var(--fg)] px-md font-medium">Copy key</button>
          <p className="text-sm text-[var(--fg-2)]">Keep it private. It's shown only this once.</p>
        </div>
      )}
      {!key && msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}

export function SendToQ() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => inputs.tokens().then((r) => setTokens(r.tokens)).catch((e) => setMsg(e.message));
  useEffect(() => { load(); }, []);

  return (
    <section className="flex max-w-[600px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Add from your phone</h2>
      <div className="flex flex-col gap-sm">
        <h3 className={label}>iPhone</h3>
        <p>Put Add to your <QMark /> in your Share menu. Tap the button on your iPhone, tap Add Shortcut, and paste your key when it asks.</p>
        <GetShortcut onMade={load} />
      </div>
      <div className="flex flex-col gap-sm">
        <h3 className={label}>Android</h3>
        <p>Add <QMark /> to your home screen (in Chrome, ⋮ then Add to Home screen). Then it shows up when you tap Share.</p>
      </div>
      {tokens.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className={label}>Your keys</h3>
          <ul className="flex flex-col gap-xs">
            {tokens.map((t) => (
              <li key={t.id} className="flex items-center justify-between text-sm">
                <span>{t.name} · made {new Date(t.created_at).toLocaleDateString()}{t.last_used_at ? ` · last used ${new Date(t.last_used_at).toLocaleDateString()}` : ''}</span>
                <button onClick={() => inputs.revokeToken(t.id).then(load)} className="text-[var(--fg-2)] underline underline-offset-4">Turn off</button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-[var(--fg-2)]">Lost your phone? Turn its key off here, and its shortcut stops working.</p>
        </div>
      )}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>
  );
}
