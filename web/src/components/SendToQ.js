import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { QMark } from './Logo';
import { useEffect, useState } from 'react';
import { API_BASE, inputs } from '../lib/api';
const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
// iPhone: Safari can't add a website to the share sheet, so a "Send to Q" Shortcut does it with a personal token.
export function SendToQ() {
    const [tokens, setTokens] = useState([]);
    const [fresh, setFresh] = useState('');
    const [msg, setMsg] = useState('');
    const load = () => inputs.tokens().then((r) => setTokens(r.tokens)).catch((e) => setMsg(e.message));
    useEffect(() => { load(); }, []);
    async function make() {
        try {
            const t = await inputs.newToken('Send to Q');
            setFresh(t.token);
            load();
        }
        catch (e) {
            setMsg(e.message);
        }
    }
    return (_jsxs("section", { className: "flex max-w-[600px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Add from your phone" }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: label, children: "Any phone" }), _jsx("p", { children: "Open q.selflux.com and add it to your home screen (Share, then Add to Home Screen). The Add button takes screenshots and links." })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: label, children: "Android" }), _jsxs("p", { children: ["Once ", _jsx(QMark, {}), " is on your home screen, it shows up when you tap Share in Photos, Maps or any app."] })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: label, children: "iPhone share sheet" }), _jsxs("p", { children: ["Install the Send to ", _jsx(QMark, {}), " Shortcut, then paste a personal key when it asks. Make your key here. It's shown once, so copy it straight away."] }), fresh ? (_jsxs("div", { className: "flex flex-col gap-xs rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsx("code", { className: "font-mono break-all select-all", children: fresh }), _jsx("button", { onClick: () => navigator.clipboard?.writeText(fresh).then(() => setMsg('Copied.')), className: "self-start text-sm underline underline-offset-4", children: "Copy key" })] })) : (_jsx("button", { onClick: make, className: "h-10 self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]", children: "Make a key" })), tokens.length > 0 && (_jsx("ul", { className: "flex flex-col gap-xs", children: tokens.map((t) => (_jsxs("li", { className: "flex items-center justify-between text-sm", children: [_jsxs("span", { children: [t.name, " \u00B7 made ", new Date(t.created_at).toLocaleDateString(), t.last_used_at ? ` · last used ${new Date(t.last_used_at).toLocaleDateString()}` : ''] }), _jsx("button", { onClick: () => inputs.revokeToken(t.id).then(load), className: "text-[var(--fg-2)] underline underline-offset-4", children: "Turn off" })] }, t.id))) })), _jsxs("details", { className: "text-sm text-[var(--fg-2)]", children: [_jsx("summary", { className: "cursor-pointer", children: "Build the Shortcut yourself" }), _jsxs("ol", { className: "mt-sm flex list-decimal flex-col gap-xs pl-lg", children: [_jsxs("li", { children: ["New Shortcut named Send to ", _jsx(QMark, {}), ". In its details, turn on Show in Share Sheet and accept Images and URLs."] }), _jsx("li", { children: "Add Get Type of Shortcut Input, then If Type is URL." }), _jsxs("li", { children: ["In the If branch: Get Contents of URL, method POST, URL ", _jsxs("code", { className: "break-all", children: [API_BASE, "/captures"] }), ", header Authorization = Bearer and your key, body Form with a Text field named text set to Shortcut Input."] }), _jsx("li", { children: "In Otherwise: the same, but a File field named file set to Shortcut Input." }), _jsxs("li", { children: ["End with Show Notification \"Sent to ", _jsx(QMark, {}), "\"."] })] })] })] }), msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }));
}
