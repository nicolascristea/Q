import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Logo, QMark } from './Logo';
import { GoButton, bigGhost, pillField, pillInput } from './ui';
const REQUEST_ACCESS_EMAIL = 'nick@selflux.com';
// Sign in with a code or link sent by email. /invite/ links land here too, with a welcome for the shared Q.
export function SignIn() {
    const invited = window.location.pathname.startsWith('/invite');
    const [email, setEmail] = useState('');
    const [state, setState] = useState('idle');
    const [error, setError] = useState('');
    const [code, setCode] = useState('');
    const [checking, setChecking] = useState(false);
    async function send(e) {
        e.preventDefault();
        if (!email.trim())
            return;
        setState('sending');
        setError('');
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
        if (error) {
            setError(friendly(error.message));
            setState('error');
        }
        else
            setState('sent');
    }
    // The code works inside the home-screen app, where the emailed link would open in Safari instead.
    async function verify(e) {
        e.preventDefault();
        if (!code.trim())
            return;
        setChecking(true);
        setError('');
        const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
        if (error) {
            setError(friendly(error.message));
            setChecking(false);
        }
    }
    const requestAccessHref = `mailto:${REQUEST_ACCESS_EMAIL}?subject=${encodeURIComponent('Q access request')}&body=${encodeURIComponent(`Hi, I'd like my own Q.${email ? `\n\nMy email: ${email}` : ''}`)}`;
    return (_jsxs("main", { className: "mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl", children: [_jsxs("div", { className: "flex flex-col items-center gap-md text-center", children: [_jsx("h1", { children: _jsx(Logo, { size: 84 }) }), _jsx("p", { className: "text-lg text-[var(--fg-2)]", children: invited ? _jsxs(_Fragment, { children: ["You've been invited to a shared ", _jsx(QMark, {}), ". Sign in with the email address the invite went to."] }) : 'Your queue of things to read, watch, listen to and visit.' })] }), state === 'sent' ? (_jsxs("form", { onSubmit: verify, className: "flex flex-col gap-md", children: [_jsxs("p", { role: "status", className: "px-lg text-center", children: ["We sent a code to ", _jsx("span", { className: "font-medium", children: email }), ". Type it here, or open the link in the email."] }), _jsxs("div", { className: pillField, children: [_jsx("input", { "aria-label": "Code", inputMode: "numeric", autoComplete: "one-time-code", autoFocus: true, required: true, pattern: "[0-9]{6,10}", value: code, onChange: (e) => setCode(e.target.value.replace(/\s/g, '')), placeholder: "Code", className: `${pillInput} tracking-[0.2em]` }), _jsx(GoButton, { label: "Sign in", busy: checking })] }), error && _jsx("p", { role: "alert", className: "px-lg text-center text-sm", children: error }), _jsx("button", { type: "button", onClick: () => { setState('idle'); setCode(''); setError(''); }, className: "self-center text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Use a different email" })] })) : (_jsxs("form", { onSubmit: send, className: "flex flex-col gap-md", children: [_jsxs("div", { className: pillField, children: [_jsx("input", { "aria-label": "Email", type: "email", required: true, autoComplete: "email", value: email, onChange: (e) => setEmail(e.target.value), placeholder: "Your email", className: pillInput }), _jsx(GoButton, { label: "Send sign-in code", busy: state === 'sending' })] }), state === 'error' && _jsx("p", { role: "alert", className: "px-lg text-center text-sm", children: error }), !invited && (_jsxs("div", { className: "flex flex-col gap-sm pt-lg", children: [_jsx("p", { className: "text-center text-sm text-[var(--fg-2)]", children: "Q is invite-only. Not a member yet?" }), _jsx("a", { href: requestAccessHref, className: bigGhost, children: "Request access" })] }))] }))] }));
}
// Supabase's messages, said the Q way.
function friendly(msg) {
    if (/rate|security purposes|too many/i.test(msg))
        return 'Too many tries. Wait a minute, then try again.';
    if (/expired|invalid/i.test(msg))
        return "That code didn't work. Check the newest email, or send a new code.";
    if (/signups not allowed|not allowed|not found/i.test(msg))
        return "That email isn't on Q yet. Ask a friend in Q to invite you, or request access.";
    if (/fetch|network/i.test(msg))
        return "Couldn't reach Q. Check your connection and try again.";
    return msg;
}
