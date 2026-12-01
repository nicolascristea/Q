import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
import { Logo, QMark } from './Logo';
import { bigGhost, bigSolid, group, note, row, rule } from './ui';
import { BACKLOG_MAX, startBacklog } from '../lib/backlog';
const input = 'min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-[var(--fg-2)]';
// First run: a name for shares ("Shared by Nick"), and a home town so distances and Travel work.
// Then, once, the chance to bring a backlog of old screenshots.
export function Onboarding({ initial, onDone }) {
    const [step, setStep] = useState('profile');
    if (step === 'backlog')
        return _jsx(BacklogStep, { onDone: onDone });
    return _jsx(ProfileStep, { initial: initial, onDone: () => setStep('backlog') });
}
function ProfileStep({ initial, onDone }) {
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
    return (_jsxs("main", { className: "mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl", children: [_jsxs("div", { className: "flex flex-col items-center gap-lg text-center", children: [_jsx(Logo, { size: 72 }), _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsxs("h1", { className: "text-[38px] leading-tight font-light tracking-[-1px]", children: ["Welcome to your ", _jsx(QMark, { weight: "light" })] }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Your name, and where you live. That's it." })] })] }), _jsxs("form", { onSubmit: save, className: "flex flex-col gap-xl", children: [_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsxs("div", { className: group, children: [_jsxs("label", { className: row, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "First name" }), _jsx("input", { value: first, onChange: (e) => setFirst(e.target.value), required: true, autoFocus: true, autoComplete: "given-name", placeholder: "Required", className: input })] }), _jsxs("label", { className: `${row} ${rule}`, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "Last name" }), _jsx("input", { value: last, onChange: (e) => setLast(e.target.value), autoComplete: "family-name", placeholder: "Optional", className: input })] })] }), _jsx("p", { className: note, children: "Your first name is how people in your shared Qs see what you share." })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("div", { className: group, children: _jsxs("label", { className: row, children: [_jsx("span", { className: "shrink-0 text-[var(--fg-2)]", children: "Home" }), _jsx("input", { value: location, onChange: (e) => setLocation(e.target.value), placeholder: "Town or zip", autoComplete: "address-level2", className: input })] }) }), _jsx("p", { className: note, children: "Shows how far places are, and sorts nearby from travel. You can add more homes in Account." })] }), msg && _jsx("p", { role: "status", className: "px-lg text-sm", children: msg }), _jsx("button", { disabled: busy || !first.trim(), className: bigSolid, children: busy ? 'Saving…' : _jsxs(_Fragment, { children: ["Start my ", _jsx(QMark, { weight: "medium" })] }) })] })] }));
}
// Step 2: pick up to 500 old screenshots. Sending starts straight away and a toast follows it from the list.
export function BacklogStep({ onDone }) {
    const picker = useRef(null);
    function picked(files) {
        const list = [...(files ?? [])].slice(0, BACKLOG_MAX);
        if (list.length === 0)
            return;
        void startBacklog(list);
        onDone();
    }
    return (_jsxs("main", { className: "mx-auto flex min-h-[100dvh] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx(Logo, { size: 48 }), _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: "2 of 2" })] }), _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsx("h1", { className: "text-[38px] leading-tight font-light tracking-[-1px]", children: "Bring your backlog" }), _jsxs("p", { className: "text-[var(--fg-2)]", children: ["All those screenshots of places, shows, books and things to buy. Pick up to ", BACKLOG_MAX, " and ", _jsx(QMark, {}), " files what it finds."] })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsxs("button", { onClick: () => picker.current?.click(), className: "flex items-center gap-md rounded-[28px] bg-[var(--panel)] p-md text-left", children: [_jsx("span", { className: "flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)]", children: _jsxs("svg", { width: "26", height: "26", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("rect", { x: "3", y: "4", width: "18", height: "16", rx: "3" }), _jsx("circle", { cx: "9", cy: "10", r: "1.8" }), _jsx("path", { d: "M21 16l-5-5-9 9" })] }) }), _jsxs("span", { className: "flex flex-col", children: [_jsx("span", { className: "text-lg font-medium", children: "Choose screenshots" }), _jsxs("span", { className: "text-sm text-[var(--fg-2)]", children: ["Up to ", BACKLOG_MAX, " now. 30 a day after that."] })] })] }), _jsx("input", { ref: picker, type: "file", accept: "image/*", multiple: true, hidden: true, onChange: (e) => picked(e.target.files) }), _jsx("p", { className: note, children: "In Photos, open Screenshots, tap Select, then drag across rows to pick lots at once. Screenshots with nothing to file, like texts or receipts, are deleted once they're read." })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("button", { onClick: onDone, className: bigGhost, children: "Skip for now" }), _jsx("p", { className: "text-center text-sm text-[var(--fg-2)]", children: "You can do this later from Add." })] })] }));
}
