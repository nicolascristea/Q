import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Logo } from './Logo';
const REQUEST_ACCESS_EMAIL = 'nick@selflux.com';
export function SignIn() {
    const [email, setEmail] = useState('');
    const [state, setState] = useState('idle');
    const [error, setError] = useState('');
    const [code, setCode] = useState('');
    const [checking, setChecking] = useState(false);
    async function send(e) {
        e.preventDefault();
        setState('sending');
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
        if (error) {
            setError(error.message);
            setState('error');
        }
        else
            setState('sent');
    }
    // The code works inside the home-screen app, where the emailed link would open in Safari instead.
    async function verify(e) {
        e.preventDefault();
        setChecking(true);
        setError('');
        const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
        if (error) {
            setError(error.message);
            setChecking(false);
        }
    }
    const requestAccessHref = `mailto:${REQUEST_ACCESS_EMAIL}?subject=${encodeURIComponent('Q access request')}&body=${encodeURIComponent(`Hi, I'd like my own Q.${email ? `\n\nMy email: ${email}` : ''}`)}`;
    return (_jsxs("main", { className: "mx-auto flex min-h-screen max-w-[450px] flex-col justify-center px-md tablet:px-lg", children: [_jsx("h1", { className: "flex justify-center", children: _jsx(Logo, { size: 84 }) }), _jsx("p", { className: "mt-md text-center text-lg text-[var(--fg-2)]", children: "Your queue of things to read, watch, listen to and visit." }), state === 'sent' ? (_jsxs("form", { onSubmit: verify, className: "mt-xl flex flex-col gap-sm", children: [_jsxs("p", { className: "text-lg", role: "status", children: ["Check ", email, ". Type the code from the email here, or open the link in the email."] }), _jsx("label", { htmlFor: "code", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Code" }), _jsx("input", { id: "code", inputMode: "numeric", autoComplete: "one-time-code", required: true, pattern: "[0-9]{6,10}", value: code, onChange: (e) => setCode(e.target.value.replace(/\s/g, '')), className: "h-10 rounded-sm bg-[var(--panel)] px-md text-lg tracking-[0.2em] shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]", placeholder: "123456" }), _jsx("button", { type: "submit", disabled: checking, className: "h-10 rounded-sm bg-light-gray font-medium text-ink transition-opacity duration-200 hover:opacity-90 disabled:opacity-60", children: checking ? 'Checking…' : 'Sign in' }), error && _jsx("p", { className: "text-sm text-[var(--fg)]", role: "alert", children: error }), _jsx("button", { type: "button", onClick: () => { setState('idle'); setCode(''); setError(''); }, className: "self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Use a different email" })] })) : (_jsxs("form", { onSubmit: send, className: "mt-xl flex flex-col gap-sm", children: [_jsx("label", { htmlFor: "email", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Email" }), _jsx("input", { id: "email", type: "email", required: true, autoComplete: "email", value: email, onChange: (e) => setEmail(e.target.value), className: "h-10 rounded-sm bg-[var(--panel)] px-md text-lg shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]", placeholder: "you@example.com" }), _jsx("button", { type: "submit", disabled: state === 'sending', className: "h-10 rounded-sm bg-light-gray font-medium text-ink transition-opacity duration-200 hover:opacity-90 disabled:opacity-60", children: state === 'sending' ? 'Sending…' : 'Send sign-in link' }), state === 'error' && _jsx("p", { className: "text-sm text-[var(--fg)]", role: "alert", children: error }), _jsx("p", { className: "mt-sm text-sm text-[var(--fg-2)]", children: "Q is invite-only. Not a member yet?" }), _jsx("a", { href: requestAccessHref, className: "flex h-10 items-center justify-center rounded-sm bg-[var(--panel)] font-medium text-[var(--fg)] shadow-inset-subtle transition-opacity duration-200 hover:opacity-90", children: "Request access" })] }))] }));
}
