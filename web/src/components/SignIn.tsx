import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { access, inviteKey, setInviteKey } from '../lib/api';
import { Logo, QMark } from './Logo';
import { GoButton, bigGhost, bigSolid, pillField, pillInput } from './ui';

const REQUEST_ACCESS_EMAIL = 'nick@selflux.com';

// Sign in with a code or link sent by email. /invite/ links land here too, with a welcome for the shared Q.
// again: the session died in the background. Say so, with the email filled in, and come back to the same view.
export function SignIn({ again = null }: { again?: string | null }) {
  const key = useInviteKey();
  const invited = window.location.pathname.startsWith('/invite') || new URLSearchParams(window.location.search).has('group');
  const [email, setEmail] = useState(again ?? '');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setState('sending'); setError('');
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: again !== null ? window.location.href : window.location.origin } });
    if (error) { setError(friendly(error.message)); setState('error'); } else setState('sent');
  }

  // The code works inside the home-screen app, where the emailed link would open in Safari instead.
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true); setError('');
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
    if (error) { setError(friendly(error.message)); setChecking(false); }
  }

  const requestAccessHref = `mailto:${REQUEST_ACCESS_EMAIL}?subject=${encodeURIComponent('Q access request')}&body=${encodeURIComponent(
    `Hi, I'd like my own Q.${email ? `\n\nMy email: ${email}` : ''}`,
  )}`;

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl">
      <div className="flex flex-col items-center gap-md text-center">
        <h1><Logo size={84} /></h1>
        {again !== null && <h2 className="text-[34px] leading-tight font-light tracking-[-0.5px]">Sign in again</h2>}
        {again === null && key.state === 'ok' && <h2 className="text-[34px] leading-tight font-light tracking-[-0.5px]">{key.from ? `${key.from} invited you` : "You're invited"}</h2>}
        {again === null && (key.state === 'used' || key.state === 'ended' || key.state === 'unknown') && (
          <h2 className="text-[34px] leading-tight font-light tracking-[-0.5px]">{key.state === 'used' ? 'That key has been used' : key.state === 'ended' ? 'That key has ended' : "That key didn't work"}</h2>
        )}
        <p className="text-lg text-[var(--fg-2)]">
          {again !== null ? <>You were signed out, so <QMark /> needs to check it's you. Your <QMark /> is just as you left it.</>
            : key.state === 'ok' ? <>Sign in with any email to start your own <span className="whitespace-nowrap"><QMark />.</span> Your queue of things to read, watch, listen to and visit.</>
            : key.state === 'used' ? <>Each key opens one <span className="whitespace-nowrap"><QMark />.</span> If you've already joined, just sign in. Otherwise ask for a new key.</>
            : key.state === 'ended' ? <>Invite keys last 30 days. If you've already joined, just sign in. Otherwise ask for a new key.</>
            : key.state === 'unknown' ? <>Check the key in your invite email and try again, or just sign in if you already have a <QMark />.</>
            : invited ? <>You've been invited to a shared <QMark />. Sign in with the email address the invite went to.</> : 'Your queue of things to read, watch, listen to and visit.'}
        </p>
      </div>

      {state === 'sent' ? (
        <form onSubmit={verify} className="flex flex-col gap-md">
          <p role="status" className="px-lg text-center">We sent a code to <span className="font-medium">{email}</span>. Type it here, or open the link in the email.</p>
          <div className={pillField}>
            <input aria-label="Code" inputMode="numeric" autoComplete="one-time-code" autoFocus required pattern="[0-9]{6,10}" value={code}
              onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))} placeholder="Code" className={`${pillInput} tracking-[0.2em]`} />
            <GoButton label="Sign in" busy={checking} />
          </div>
          {error && <p role="alert" className="px-lg text-center text-sm">{error}</p>}
          <button type="button" onClick={() => { setState('idle'); setCode(''); setError(''); }} className="self-center text-sm text-[var(--fg-2)] underline underline-offset-4">
            Use a different email
          </button>
        </form>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-md">
          {key.state === 'ok' && (
            <div className="flex items-center justify-between rounded-full bg-[var(--panel)] px-lg py-md">
              <span className="text-[var(--fg-2)]">Invite key</span><span className="font-mono tracking-[0.15em]">{key.key}</span>
            </div>
          )}
          <div className={pillField}>
            <input aria-label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email" className={pillInput} />
            <GoButton label="Send sign-in code" busy={state === 'sending'} />
          </div>
          {state === 'error' && <p role="alert" className="px-lg text-center text-sm">{error}</p>}
          {again && (
            <button type="button" onClick={() => setEmail('')} className="self-center text-sm font-medium text-[var(--label)]">Use a different email</button>
          )}
        </form>
      )}
      {state !== 'sent' && !invited && again === null && key.state !== 'ok' && (
        <div className="flex flex-col gap-sm">
          <p className="text-center text-sm text-[var(--fg-2)]">Q is invite-only. Not a member yet?</p>
          <JoinOptions email={email} fallback={requestAccessHref} onKey={key.use} />
        </div>
      )}
    </main>
  );
}

type KeyState = { state: 'none' | 'checking' | 'ok' | 'used' | 'ended' | 'unknown'; key: string; from: string | null; use: (k: string) => void };

// The invite key from ?key= (the email's link), or one kept from earlier on this device. Checked before sign-in, so the page can say who sent it.
function useInviteKey(): KeyState {
  const [key, setKey] = useState(inviteKey() ?? '');
  const [state, setState] = useState<KeyState['state']>(key ? 'checking' : 'none');
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    setState('checking');
    access.checkKey(key).then((r) => {
      if (!live) return;
      setState(r.status); setFrom(r.from ?? null);
      setInviteKey(r.status === 'ok' ? key : null);
    }).catch(() => live && setState('none'));
    return () => { live = false; };
  }, [key]);
  return { state, key: key.toUpperCase(), from, use: setKey };
}

const textLink = 'self-center py-sm text-sm font-medium text-[var(--label)]';
const looksLikeEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

// For people without a Q: Request access is the main way in, and a key (from an invite) is the side door.
// Request access lands on the admin's Invite friends page; if Q can't take it, it falls back to an email.
// With an email already known it sends in one tap; otherwise it asks for one first.
// primary: there's no other main action on the screen (signed in, no Q). On the sign-in page, sign-in is the main
// action, so these take the outline style: one solid button per screen.
function JoinOptions({ email, fallback, onKey, primary = false }: { email: string; fallback: string; onKey: (k: string) => void; primary?: boolean }) {
  const btn = primary ? bigSolid : `${bigGhost} disabled:opacity-60`;
  const [mode, setMode] = useState<'start' | 'email' | 'key'>('start');
  const [addr, setAddr] = useState(email);
  const [k, setK] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  useEffect(() => { setAddr(email); }, [email]);

  async function request(to: string) {
    setState('sending');
    try { await access.request(to); setState('done'); } catch { setState('error'); }
  }
  if (state === 'done') return <p role="status" className="px-lg text-center text-sm">Thanks. If there's room, you'll get an email with an invite key.</p>;
  const error = state === 'error' && <p role="alert" className="px-lg text-center text-sm">That didn't go through. <a className="underline underline-offset-4" href={fallback}>Ask by email instead</a>.</p>;

  if (mode === 'key') return (
    <form className="flex flex-col gap-sm" onSubmit={(e) => { e.preventDefault(); if (k.trim()) onKey(k.trim()); }}>
      <input aria-label="Invite key" autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} value={k} onChange={(e) => setK(e.target.value)}
        placeholder="Invite key, like QK7X-M2PQ" className={`h-16 rounded-full bg-[var(--panel)] px-lg text-lg outline-none placeholder:text-[var(--fg-2)] ${k ? 'font-mono tracking-[0.15em]' : ''}`} />
      <button className={btn}>Use key</button>
      <button type="button" onClick={() => setMode('start')} className={textLink}>I don't have a key</button>
    </form>
  );
  if (mode === 'email') return (
    <form className="flex flex-col gap-sm" onSubmit={(e) => { e.preventDefault(); if (looksLikeEmail(addr)) request(addr.trim()); }}>
      <input aria-label="Your email" type="email" required autoFocus autoComplete="email" value={addr} onChange={(e) => setAddr(e.target.value)}
        placeholder="Your email" className="h-16 rounded-full bg-[var(--panel)] px-lg text-lg outline-none placeholder:text-[var(--fg-2)]" />
      <button disabled={state === 'sending'} className={btn}>{state === 'sending' ? 'Sending…' : 'Request access'}</button>
      {error}
    </form>
  );
  return (
    <div className="flex flex-col gap-sm">
      <button type="button" disabled={state === 'sending'} className={btn}
        onClick={() => (looksLikeEmail(addr) ? request(addr.trim()) : setMode('email'))}>
        {state === 'sending' ? 'Sending…' : 'Request access'}
      </button>
      {error}
      <button type="button" onClick={() => setMode('key')} className={textLink}>I have an invite key</button>
    </div>
  );
}

// Signed in, but this email has no Q: no shared-Q invite and no working key. Type a key, ask, or use another email.
export function NoAccess({ email, onKey }: { email: string; onKey: () => void }) {
  const key = useInviteKey();
  // Once per key, so a key the API still refuses can't bounce back and forth.
  const [tried, setTried] = useState<string | null>(null);
  useEffect(() => { if (key.state === 'ok' && tried !== key.key) { setTried(key.key); onKey(); } }, [key.state, key.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl">
      <div className="flex flex-col items-center gap-md text-center">
        <h1><Logo size={84} /></h1>
        <h2 className="text-[34px] leading-tight font-light tracking-[-0.5px]">No <QMark weight="light" /> for this email yet</h2>
        <p className="text-lg text-[var(--fg-2)]">
          {key.state === 'used' ? 'That key has been used. ' : key.state === 'ended' ? 'That key has ended. ' : key.state === 'unknown' ? "That key didn't work. " : ''}
          <span className="font-medium text-[var(--fg)]">{email}</span> isn't invited yet. Ask for access, or use an invite key if you have one.
        </p>
      </div>
      <div className="flex flex-col gap-sm">
        <JoinOptions email={email} fallback={`mailto:${REQUEST_ACCESS_EMAIL}?subject=${encodeURIComponent('Q access request')}`} onKey={key.use} primary />
        <button type="button" onClick={() => { setInviteKey(null); supabase.auth.signOut(); }} className="self-center pt-md text-sm text-[var(--fg-2)] underline underline-offset-4">Use a different email</button>
      </div>
    </main>
  );
}

// Supabase's messages, said the Q way.
function friendly(msg: string): string {
  if (/rate|security purposes|too many/i.test(msg)) return 'Too many tries. Wait a minute, then try again.';
  if (/expired|invalid/i.test(msg)) return "That code didn't work. Check the newest email, or send a new code.";
  if (/signups not allowed|not allowed|not found/i.test(msg)) return "That email isn't on Q yet. Ask a friend in Q to invite you, or request access.";
  if (/fetch|network/i.test(msg)) return "Couldn't reach Q. Check your connection and try again.";
  return msg;
}
