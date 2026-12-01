import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { QMark } from './Logo';
import { useState } from 'react';
import { inputs } from '../lib/api';
// Both shortcuts are built by tools/build_shortcuts.py and signed on a Mac with `shortcuts sign --mode anyone`.
export const SHORTCUTS = {
    share: { name: 'Add to your Q', url: '/add-to-your-q.shortcut' },
    screenshot: { name: 'Screenshot to your Q', url: '/screenshot-to-your-q.shortcut' },
};
// iOS Safari (and home-screen apps) can refuse navigator.clipboard, so fall back to selecting a hidden field and copying.
export async function copyText(text) {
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
// Copies text that is still being fetched. Safari only allows a copy during the tap, so hand it a ClipboardItem
// holding the pending text, which keeps the tap's permission while the key is made.
async function copyPending(text) {
    try {
        if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write)
            throw new Error('no ClipboardItem');
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })]);
        return true;
    }
    catch {
        return copyText(await text);
    }
}
// iPhone: Safari can't add a website to the share sheet, so a ready-made "Add to your Q" Shortcut (public/add-to-your-q.shortcut,
// signed on a Mac with `shortcuts sign`) posts to /captures with a personal key it asks for on install.
// One tap makes the key, copies it and opens the shortcut, so the person only has to paste when Shortcuts asks.
export function GetShortcut({ which = 'share', onMade, compact }) {
    const { name, url } = SHORTCUTS[which];
    const [key, setKey] = useState('');
    const [msg, setMsg] = useState('');
    function get() {
        const made = key ? Promise.resolve(key) : inputs.newToken(name).then((t) => t.token);
        const copied = copyPending(made);
        made.then(async (k) => {
            setKey(k);
            onMade?.();
            const ok = await copied;
            setMsg(ok ? 'Your key is copied.' : 'Copy your key with the button below.');
            window.location.href = url;
        }).catch((e) => setMsg(e.message));
    }
    if (compact && !key)
        return _jsx("button", { onClick: get, className: "h-10 shrink-0 rounded-full bg-[var(--fg)] px-md text-sm font-medium text-[var(--ground)]", children: "Get shortcut" });
    return (_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("button", { onClick: get, className: "flex h-10 items-center self-start rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]", children: _jsxs("span", { children: ["Get the ", name.slice(0, -1), _jsx(QMark, {}), " shortcut"] }) }), key && (_jsxs("div", { className: "flex flex-col gap-sm rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsxs("p", { children: [_jsx("strong", { className: "font-medium", children: "This is your key." }), " ", msg, " When the shortcut asks for your key, paste it there."] }), _jsx("code", { className: "font-mono break-all select-all", children: key }), _jsx("button", { onClick: () => copyText(key).then((ok) => setMsg(ok ? 'Your key is copied.' : 'Press and hold the key, then tap Copy.')), className: "h-10 self-start rounded-sm border border-[var(--fg)] px-md font-medium", children: "Copy key" }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: "Keep it private. It's shown only this once." })] })), !key && msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }));
}
