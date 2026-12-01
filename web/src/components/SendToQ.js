import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { QMark } from './Logo';
import { EMAIL_IN } from './Help';
import { useEffect, useState } from 'react';
import { inputs } from '../lib/api';
export const SHORTCUT_URL = '/send-to-q.shortcut';
// iOS Safari (and home-screen apps) can refuse navigator.clipboard, so fall back to selecting a hidden field and copying.
async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    }
    catch { /* fall through */ }
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    el.style.fontSize = '16px'; // keeps iOS from zooming
    document.body.appendChild(el);
    el.focus();
    el.setSelectionRange(0, text.length);
    let ok = false;
    try {
        ok = document.execCommand('copy');
    }
    catch {
        ok = false;
    }
    el.remove();
    return ok;
}
const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
// iPhone: Safari can't add a website to the share sheet, so a ready-made "Send to Q" Shortcut (public/send-to-q.shortcut,
// signed on a Mac with `shortcuts sign`) posts to /captures with a personal token it asks for on install. Email is the fallback.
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
    return (_jsxs("section", { className: "flex max-w-[600px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Add from your phone" }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: label, children: "Any phone" }), _jsx("p", { children: "Open q.selflux.com and add it to your home screen (Share, then Add to Home Screen). The Add button takes screenshots and links." })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: label, children: "Android" }), _jsxs("p", { children: ["Once ", _jsx(QMark, {}), " is on your home screen, it shows up when you tap Share in Photos, Maps or any app."] })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: label, children: "iPhone share sheet" }), _jsxs("p", { children: ["iPhone doesn't let websites into the Share menu, so ", _jsx(QMark, {}), " has a ready-made Send to ", _jsx(QMark, {}), " shortcut. It needs a key: a private password that tells ", _jsx(QMark, {}), " the things you send are yours."] }), _jsxs("ol", { className: "flex list-decimal flex-col gap-sm pl-lg", children: [_jsx("li", { children: _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsx("span", { children: "Make your key and copy it. It's shown only once." }), fresh ? (_jsxs("div", { className: "flex flex-col gap-xs rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsx("code", { className: "font-mono break-all select-all", children: fresh }), _jsx("button", { onClick: () => copyText(fresh).then((ok) => setMsg(ok ? 'Copied. Now get the shortcut.' : 'Couldn\'t copy. Press and hold the key above, then tap Copy.')), className: "h-10 self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]", children: "Copy key" })] })) : (_jsx("button", { onClick: make, className: "h-10 self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]", children: "Make a key" }))] }) }), _jsx("li", { children: _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsx("span", { children: "On your iPhone, get the shortcut and tap Add Shortcut. When it asks for your key, paste it." }), _jsx("a", { href: SHORTCUT_URL, className: "flex h-10 items-center self-start rounded-sm border border-[var(--fg)] px-md font-medium", children: _jsxs("span", { children: ["Get the Send to ", _jsx(QMark, {}), " shortcut"] }) })] }) }), _jsxs("li", { children: ["In Photos, Safari or Maps, tap Share, then Send to ", _jsx(QMark, {}), ". The first time, tap Allow so it can reach ", _jsx(QMark, {}), "."] })] }), tokens.length > 0 && (_jsx("ul", { className: "flex flex-col gap-xs", children: tokens.map((t) => (_jsxs("li", { className: "flex items-center justify-between text-sm", children: [_jsxs("span", { children: [t.name, " \u00B7 made ", new Date(t.created_at).toLocaleDateString(), t.last_used_at ? ` · last used ${new Date(t.last_used_at).toLocaleDateString()}` : ''] }), _jsx("button", { onClick: () => inputs.revokeToken(t.id).then(load), className: "text-[var(--fg-2)] underline underline-offset-4", children: "Turn off" })] }, t.id))) })), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: "Lost your phone? Turn its key off here, and the shortcut stops working." })] }), _jsxs("details", { className: "flex flex-col gap-sm", children: [_jsx("summary", { className: "cursor-pointer text-sm text-[var(--fg-2)]", children: "No key? Use email instead" }), _jsxs("ol", { className: "mt-sm flex list-decimal flex-col gap-xs pl-lg text-sm", children: [_jsxs("li", { children: ["Open Shortcuts, tap +, and name it Send to ", _jsx(QMark, {}), "."] }), _jsx("li", { children: "Tap \u24D8, turn on Show in Share Sheet, and set it to receive only Images and URLs." }), _jsxs("li", { children: ["Add Send Email. Recipient ", _jsx("code", { className: "font-mono select-all", children: EMAIL_IN }), ", message Shortcut Input."] }), _jsx("li", { children: "Tap the arrow on Send Email. Set From to the address you sign in with, and turn off Show Compose Sheet." })] })] }), msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }));
}
