import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
import { Logo, QMark } from './Logo';
import { bigSolid, group, note, row, rule } from './ui';
const input = 'min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-[var(--fg-2)]';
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
                setMsg(`Couldn't find "${location}". You can add it later in Account.`);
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
    return (_jsxs("main", { className: "mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl", children: [_jsx(Logo, { size: 48 }), _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsxs("h1", { className: "text-[38px] leading-tight font-light tracking-[-1px]", children: ["Welcome to your ", _jsx(QMark, { weight: "light" })] }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Your name, and where you live. That's it." })] }), _jsxs("form", { onSubmit: save, className: "flex flex-col gap-xl", children: [_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsxs("div", { className: group, children: [_jsxs("label", { className: row, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "First name" }), _jsx("input", { value: first, onChange: (e) => setFirst(e.target.value), required: true, autoFocus: true, autoComplete: "given-name", placeholder: "Required", className: input })] }), _jsxs("label", { className: `${row} ${rule}`, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "Last name" }), _jsx("input", { value: last, onChange: (e) => setLast(e.target.value), autoComplete: "family-name", placeholder: "Optional", className: input })] })] }), _jsx("p", { className: note, children: "Your first name is how people in your shared Qs see what you share." })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("div", { className: group, children: _jsxs("label", { className: row, children: [_jsx("span", { className: "shrink-0 text-[var(--fg-2)]", children: "Home" }), _jsx("input", { value: location, onChange: (e) => setLocation(e.target.value), placeholder: "Town or zip", autoComplete: "address-level2", className: input })] }) }), _jsx("p", { className: note, children: "Shows how far places are, and sorts nearby from travel. You can add more homes in Account." })] }), msg && _jsx("p", { role: "status", className: "px-lg text-sm", children: msg }), _jsx("button", { disabled: busy || !first.trim(), className: bigSolid, children: busy ? 'Saving…' : _jsxs(_Fragment, { children: ["Start my ", _jsx(QMark, { weight: "medium" })] }) })] })] }));
}
