import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
import { Logo } from './Logo';
const field = 'h-11 w-full rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]';
// First run: a name for shares ("Shared by Nick"), and a home town so distances and Travel work.
export function Onboarding({ initial, onDone }) {
    const [first, setFirst] = useState(initial.first);
    const [last, setLast] = useState(initial.last);
    const [location, setLocation] = useState('');
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState('');
    async function save(e) {
        e.preventDefault();
        if (!first.trim())
            return;
        setBusy(true);
        setMsg('');
        try {
            const at = location.trim() ? await geocode(location) : null;
            const r = await account.saveProfile({ first_name: first, last_name: last, location, ...(at ? { lat: at.lat, lng: at.lng } : {}) });
            if (r.location_found === false) {
                setMsg(`Couldn't find "${location}". You can add it later in your Profile.`);
                setTimeout(onDone, 2500);
            }
            else
                onDone();
        }
        catch (err) {
            setMsg(err.message);
            setBusy(false);
        }
    }
    return (_jsxs("main", { className: "mx-auto flex min-h-screen max-w-[440px] flex-col justify-center gap-xl px-md py-xl", children: [_jsx(Logo, { size: 48 }), _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsx("h1", { className: "text-[38px] leading-tight font-light tracking-[-1px]", children: "Welcome to your Q" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Your name, and where you live. That's it." })] }), _jsxs("form", { onSubmit: save, className: "flex flex-col gap-lg", children: [_jsxs("label", { className: "flex flex-col gap-xs", children: [_jsx("span", { className: "text-sm font-medium", children: "First name" }), _jsx("input", { value: first, onChange: (e) => setFirst(e.target.value), required: true, autoFocus: true, autoComplete: "given-name", className: field })] }), _jsxs("label", { className: "flex flex-col gap-xs", children: [_jsxs("span", { className: "text-sm font-medium", children: ["Last name ", _jsx("span", { className: "font-normal text-[var(--fg-2)]", children: "(optional)" })] }), _jsx("input", { value: last, onChange: (e) => setLast(e.target.value), autoComplete: "family-name", className: field })] }), _jsxs("label", { className: "flex flex-col gap-xs", children: [_jsxs("span", { className: "text-sm font-medium", children: ["Where do you live? ", _jsx("span", { className: "font-normal text-[var(--fg-2)]", children: "(recommended)" })] }), _jsx("input", { value: location, onChange: (e) => setLocation(e.target.value), placeholder: "Town or zip, e.g. Santa Cruz, CA", autoComplete: "address-level2", className: field }), _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: "Used to show how far places are, and to sort nearby from travel. Add more homes in your Profile." })] }), msg && _jsx("p", { role: "status", className: "text-sm", children: msg }), _jsx("button", { disabled: busy || !first.trim(), className: "h-11 rounded-sm bg-[var(--fg)] text-base font-medium text-[var(--ground)] disabled:opacity-60", children: busy ? 'Saving…' : 'Start my Q' })] })] }));
}
