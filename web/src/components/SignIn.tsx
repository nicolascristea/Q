import { useState } from 'react';
import { supabase } from '../lib/supabase';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    if (error) { setError(error.message); setState('error'); } else setState('sent');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[450px] flex-col justify-center px-md tablet:px-lg">
      <h1 className="text-[84px] leading-none font-black tracking-[-2px]">Q</h1>
      <p className="mt-sm text-lg text-[var(--fg-2)]">Everything you meant to watch, visit, read and try.</p>
      {state === 'sent' ? (
        <p className="mt-xl text-lg" role="status">Check {email} for a sign-in link.</p>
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
          <p className="text-sm text-[var(--fg-2)]">Q is invite-only.</p>
        </form>
      )}
    </main>
  );
}
