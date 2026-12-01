import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Popover } from './Popover';
const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 hover:bg-[var(--panel)]';
export function AddButton({ onClick, current }) {
    return (_jsx("button", { onClick: onClick, "aria-label": "Add", "aria-current": current ? 'page' : undefined, title: "Add", className: iconBtn, children: _jsxs("svg", { width: "28", height: "28", viewBox: "0 0 28 28", fill: "none", "aria-hidden": "true", children: [_jsx("circle", { cx: "14", cy: "14", r: "12.5", stroke: "currentColor", strokeWidth: "1.75" }), _jsx("path", { d: "M14 8.5v11M8.5 14h11", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round" })] }) }));
}
export function HelpButton({ onClick, current }) {
    return (_jsx("button", { onClick: onClick, "aria-label": "Help", "aria-current": current ? 'page' : undefined, title: "Help", className: iconBtn, children: _jsxs("svg", { width: "26", height: "26", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "12", cy: "12", r: "10" }), _jsx("path", { d: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5" }), _jsx("circle", { cx: "12", cy: "17.6", r: "0.4", fill: "currentColor" })] }) }));
}
// Groups: two people, for sharing with the people you know.
export function GroupsButton({ onClick, current }) {
    return (_jsx("button", { onClick: onClick, "aria-label": "Groups", "aria-current": current ? 'page' : undefined, title: "Groups", className: iconBtn, children: _jsxs("svg", { width: "26", height: "26", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "9", cy: "8", r: "3.5" }), _jsx("path", { d: "M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" }), _jsx("path", { d: "M15.5 4.7a3.5 3.5 0 0 1 0 6.6" }), _jsx("path", { d: "M17.5 13.9c2.3.9 4 3.2 4 6.1" })] }) }));
}
export function initials(first, last, fallback) {
    const f = (first ?? '').trim(), l = (last ?? '').trim();
    if (f)
        return (f[0] + (l[0] ?? '')).toUpperCase();
    return (fallback.trim()[0] ?? '?').toUpperCase();
}
// Initials in a circle; tap for who you are, your profile and sign out.
export function Avatar({ text, name, email, onProfile, onSignOut }) {
    return (_jsx(Popover, { label: "Account", align: "right", trigger: (open, toggle) => (_jsx("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", "aria-label": `Account: ${name}`, className: "flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg)] text-sm font-medium tracking-[0.02em] text-[var(--ground)]", children: text })), children: (close) => (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex flex-col pb-xs", children: [_jsx("span", { className: "font-medium", children: name }), _jsx("span", { className: "text-sm break-all text-[var(--fg-2)]", children: email })] }), _jsx("hr", { className: "border-[var(--fg-2)] opacity-40" }), _jsx("button", { onClick: () => { close(); onProfile(); }, className: "rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]", children: "Profile" }), _jsx("button", { onClick: () => { close(); onSignOut(); }, className: "rounded-sm px-sm py-xs text-left hover:bg-[var(--panel)]", children: "Sign out" })] })) }));
}
