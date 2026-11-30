import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Popover } from './Popover';
const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 hover:bg-[var(--panel)]';
export function AddButton({ onClick, current }) {
    return (_jsx("button", { onClick: onClick, "aria-label": "Add", "aria-current": current ? 'page' : undefined, title: "Add", className: iconBtn, children: _jsxs("svg", { width: "28", height: "28", viewBox: "0 0 28 28", fill: "none", "aria-hidden": "true", children: [_jsx("circle", { cx: "14", cy: "14", r: "12.5", stroke: "currentColor", strokeWidth: "1.75" }), _jsx("path", { d: "M14 8.5v11M8.5 14h11", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round" })] }) }));
}
export function HelpButton({ onClick, current }) {
    return (_jsx("button", { onClick: onClick, "aria-label": "Help", "aria-current": current ? 'page' : undefined, title: "Help", className: iconBtn, children: _jsxs("svg", { width: "26", height: "26", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("path", { d: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5" }), _jsx("circle", { cx: "12", cy: "17.6", r: "0.4", fill: "currentColor" })] }) }));
}
export function SettingsButton({ onClick, current }) {
    return (_jsx("button", { onClick: onClick, "aria-label": "Settings", "aria-current": current ? 'page' : undefined, title: "Settings", className: iconBtn, children: _jsxs("svg", { width: "26", height: "26", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "12", cy: "12", r: "3" }), _jsx("path", { d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" })] }) }));
}
export function initials(first, last, fallback) {
    const f = (first ?? '').trim(), l = (last ?? '').trim();
    if (f)
        return (f[0] + (l[0] ?? '')).toUpperCase();
    return (fallback.trim()[0] ?? '?').toUpperCase();
}
// Initials in a circle; tap for who you are, settings and sign out.
export function Avatar({ text, name, email, onSettings, onSignOut }) {
    return (_jsx(Popover, { label: "Account", align: "right", trigger: (open, toggle) => (_jsx("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", "aria-label": `Account: ${name}`, className: "flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg)] text-sm font-medium tracking-[0.02em] text-[var(--ground)]", children: text })), children: (close) => (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex flex-col pb-xs", children: [_jsx("span", { className: "font-medium", children: name }), _jsx("span", { className: "text-sm break-all text-[var(--fg-2)]", children: email })] }), _jsx("hr", { className: "border-[var(--fg-2)] opacity-40" }), _jsx("button", { onClick: () => { close(); onSettings(); }, className: "rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]", children: "Settings" }), _jsx("button", { onClick: () => { close(); onSignOut(); }, className: "rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]", children: "Sign out" })] })) }));
}
