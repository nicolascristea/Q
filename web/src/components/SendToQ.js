import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { inputs } from '../lib/api';
import { row, rowAction, rule } from './ui';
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
// Two taps, so nobody gets stranded: Get shortcut makes the key and copies it (a toast says so), then Open shortcut opens the file
// in a new tab. From a home-screen app that leaves Q where it was, so the person can come back and copy the key again.
// The key stays on the row, hidden until tapped; tapping shows it and copies it again.
export function GetShortcut({ which = 'share', title, sub, first, onMade, toast }) {
    const { name, url } = SHORTCUTS[which];
    const [key, setKey] = useState('');
    const [shown, setShown] = useState(false);
    const [busy, setBusy] = useState(false);
    function get() {
        setBusy(true);
        const made = inputs.newToken(name).then((t) => t.token);
        const copied = copyPending(made);
        made.then(async (k) => {
            setKey(k);
            onMade?.();
            if (await copied)
                toast('Key copied. Now tap Open shortcut.');
            else {
                setShown(true);
                toast('Couldn\'t copy. Tap your key to copy it.');
            }
        }).catch((e) => toast(e.message)).finally(() => setBusy(false));
    }
    function copyAgain() {
        setShown(true);
        copyText(key).then((ok) => toast(ok ? 'Key copied' : 'Press and hold the key, then tap Copy.'));
    }
    return (_jsxs("div", { className: first ? '' : rule, children: [_jsxs("div", { className: `${row} py-md`, children: [_jsxs("span", { className: "flex min-w-0 flex-col gap-[2px]", children: [_jsx("span", { children: title }), _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: sub })] }), key
                        ? _jsxs("a", { href: url, target: "_blank", rel: "noopener", className: `${rowAction} flex items-center gap-xs`, children: ["Open shortcut", external] })
                        : _jsx("button", { onClick: get, disabled: busy, className: rowAction, children: busy ? 'Making key…' : 'Get shortcut' })] }), key && (_jsxs("button", { onClick: copyAgain, "aria-label": shown ? `Your key ${key}. Tap to copy` : 'Show and copy your key', className: "mx-lg mb-md flex w-[calc(100%-40px)] items-center justify-between gap-md rounded-[16px] bg-[var(--panel)] px-md py-sm text-left", children: [_jsxs("span", { className: "flex min-w-0 flex-col gap-[2px]", children: [_jsx("span", { className: "text-sm text-[var(--fg-2)]", children: shown ? 'Your key · tap to copy again' : 'Your key · tap to show and copy' }), _jsx("code", { className: "font-mono break-all select-all", children: shown ? key : `${'•'.repeat(12)}${key.slice(-4)}` })] }), copyIcon] }))] }));
}
const external = _jsx("svg", { width: "12", height: "12", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M4 10L10 4M5 4h5v5", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }) });
export const copyIcon = _jsxs("svg", { width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinejoin: "round", "aria-hidden": "true", className: "shrink-0", children: [_jsx("rect", { x: "8", y: "8", width: "12", height: "12", rx: "3" }), _jsx("path", { d: "M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" })] });
