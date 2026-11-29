import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { supabase } from '../lib/supabase';
export function SignIn() {
    const [email, setEmail] = useState('');
    const [state, setState] = useState('idle');
    const [error, setError] = useState('');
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
    return (_jsxs("main", { className: "mx-auto flex min-h-screen max-w-[450px] flex-col justify-center px-md tablet:px-lg", children: [_jsx("h1", { className: "text-[84px] leading-none font-black tracking-[-2px]", children: "Q" }), _jsx("p", { className: "mt-sm text-lg text-[var(--fg-2)]", children: "Everything you meant to watch, visit, read and try." }), state === 'sent' ? (_jsxs("p", { className: "mt-xl text-lg", role: "status", children: ["Check ", email, " for a sign-in link."] })) : (_jsxs("form", { onSubmit: send, className: "mt-xl flex flex-col gap-sm", children: [_jsx("label", { htmlFor: "email", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Email" }), _jsx("input", { id: "email", type: "email", required: true, autoComplete: "email", value: email, onChange: (e) => setEmail(e.target.value), className: "h-10 rounded-sm bg-[var(--panel)] px-md text-lg shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]", placeholder: "you@example.com" }), _jsx("button", { type: "submit", disabled: state === 'sending', className: "h-10 rounded-sm bg-light-gray font-medium text-ink transition-opacity duration-200 hover:opacity-90 disabled:opacity-60", children: state === 'sending' ? 'Sending…' : 'Send sign-in link' }), state === 'error' && _jsx("p", { className: "text-sm text-[var(--fg)]", role: "alert", children: error }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: "Q is invite-only." })] }))] }));
}
