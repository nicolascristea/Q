import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Logo } from './Logo';

const REQUEST_ACCESS_EMAIL = 'nick@selflux.com';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    if (error) { setError(error.message); setState('error'); } else setState('sent');
  }

  // The code works inside the home-screen app, where the emailed link would open in Safari instead.
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setError('');
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
    if (error) { setError(error.message); setChecking(false); }
  }

  const requestAccessHref = `mailto:${REQUEST_ACCESS_EMAIL}?subject=${encodeURIComponent('Q access request')}&body=${encodeURIComponent(
    `Hi, I'd like my own Q.${email ? `\n\nMy email: ${email}` : ''}`,
  )}`;

  return (
    <main className="mx-auto flex min-h-screen max-w-[450px] flex-col justify-center px-md tablet:px-lg">
      <h1 className="flex justify-center"><Logo size={84} /></h1>
      <p className="mt-md text-center text-lg text-[var(--fg-2)]">Your queue of things to read, watch, listen to and visit.</p>
      {state === 'sent' ? (
        <form onSubmit={verify} className="mt-xl flex flex-col gap-sm">
          <p className="text-lg" role="status">Check {email}. Type the code from the email here, or open the link in the email.</p>
          <label htmlFor="code" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Code</label>
          <input
            id="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6,10}" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))}
            className="h-10 rounded-sm bg-[var(--panel)] px-md text-lg tracking-[0.2em] shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]"
            placeholder="123456"
          />
          <button type="submit" disabled={checking}
            className="h-10 rounded-sm bg-light-gray font-medium text-ink transition-opacity duration-200 hover:opacity-90 disabled:opacity-60">
            {checking ? 'Checking…' : 'Sign in'}
          </button>
          {error && <p className="text-sm text-[var(--fg)]" role="alert">{error}</p>}
          <button type="button" onClick={() => { setState('idle'); setCode(''); setError(''); }} className="self-start text-sm text-[var(--fg-2)] underline underline-offset-4">
            Use a different email
          </button>
        </form>
      ) : (
        <form onSubmit={send} className="mt-xl flex flex-col gap-sm">
          <label htmlFor="email" className="text-sm tracking-[0.08em] uppercase text-[var(--label)]">Email</label>
          <input
            id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="h-10 rounded-sm bg-[var(--panel)] px-md text-lg shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]"
            placeholder="you@example.com"
          />
          <button type="submit" disabled={state === 'sending'}
            className="h-10 rounded-sm bg-light-gray font-medium text-ink transition-opacity duration-200 hover:opacity-90 disabled:opacity-60">
            {state === 'sending' ? 'Sending…' : 'Send sign-in link'}
          </button>
          {state === 'error' && <p className="text-sm text-[var(--fg)]" role="alert">{error}</p>}
          <p className="mt-sm text-sm text-[var(--fg-2)]">Q is invite-only. Not a member yet?</p>
          <a href={requestAccessHref}
            className="flex h-10 items-center justify-center rounded-sm bg-[var(--panel)] font-medium text-[var(--fg)] shadow-inset-subtle transition-opacity duration-200 hover:opacity-90">
            Request access
          </a>
        </form>
      )}
    </main>
  );
}
