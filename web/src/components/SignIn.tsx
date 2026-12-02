import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Logo, QMark } from './Logo';
import { GoButton, bigGhost, pillField, pillInput } from './ui';

const REQUEST_ACCESS_EMAIL = 'nick@selflux.com';

// Sign in with a code or link sent by email. /invite/ links land here too, with a welcome for the shared Q.
// again: the session died in the background. Say so, with the email filled in, and come back to the same view.
export function SignIn({ again = null }: { again?: string | null }) {
  const invited = window.location.pathname.startsWith('/invite');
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
        <p className="text-lg text-[var(--fg-2)]">
          {again !== null ? <>You were signed out, so <QMark /> needs to check it's you. Your <QMark /> is just as you left it.</> : invited ? <>You've been invited to a shared <QMark />. Sign in with the email address the invite went to.</> : 'Your queue of things to read, watch, listen to and visit.'}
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
          <div className={pillField}>
            <input aria-label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email" className={pillInput} />
            <GoButton label="Send sign-in code" busy={state === 'sending'} />
          </div>
          {state === 'error' && <p role="alert" className="px-lg text-center text-sm">{error}</p>}
          {again && (
            <button type="button" onClick={() => setEmail('')} className="self-center text-sm font-medium text-[var(--label)]">Use a different email</button>
          )}
          {!invited && again === null && (
            <div className="flex flex-col gap-sm pt-lg">
              <p className="text-center text-sm text-[var(--fg-2)]">Q is invite-only. Not a member yet?</p>
              <a href={requestAccessHref} className={bigGhost}>Request access</a>
            </div>
          )}
        </form>
      )}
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
