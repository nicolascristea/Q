import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Pattern } from './Pattern';
// Shared pieces of the Q look: grouped rounded rows, pills, checks, skeletons and the empty/error message.
export const group = 'flex flex-col overflow-hidden rounded-[24px] bg-[var(--panel)]';
export const row = 'flex min-h-[56px] items-center justify-between gap-md px-lg';
export const rule = 'border-t border-[color-mix(in_srgb,var(--fg-2)_22%,transparent)]';
export const heading = 'px-lg text-sm font-medium text-[var(--fg-2)]';
export const note = 'px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]';
const pill = 'h-10 shrink-0 rounded-full px-md text-sm font-medium transition-opacity duration-200 disabled:opacity-60';
export const solid = `${pill} bg-[var(--fg)] text-[var(--ground)]`;
export const ghost = `${pill} ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]`;
// Full-width primary and secondary buttons.
export const bigSolid = 'h-14 w-full rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)] transition-opacity duration-200 disabled:opacity-60';
export const bigGhost = 'flex h-14 w-full items-center justify-center rounded-full text-lg font-medium ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]';
// A pill-shaped field with room for a round button on its right.
export const pillField = 'flex h-16 items-center gap-xs rounded-full bg-[var(--panel)] p-[6px] pl-lg';
export const pillInput = 'h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[var(--fg-2)]';
// An action inside a row is just text in the accent colour, never a pill.
export const rowAction = 'shrink-0 py-sm pl-sm text-base font-medium text-[var(--label)] transition-opacity duration-200 hover:opacity-80 disabled:opacity-50';
export const tick = _jsx("svg", { width: "16", height: "16", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", className: "shrink-0 text-[var(--label)]", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) });
export const chevron = _jsx("svg", { width: "8", height: "14", viewBox: "0 0 8 14", fill: "none", "aria-hidden": "true", className: "text-[var(--fg-2)]", children: _jsx("path", { d: "M1.5 1.5L6.5 7l-5 5.5", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }) });
export const arrow = _jsx("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M5 12h13M13 6l6 6-6 6", stroke: "currentColor", strokeWidth: "2.4", strokeLinecap: "round", strokeLinejoin: "round" }) });
// The round → that sits inside a pill field.
export function GoButton({ label, busy, onClick }) {
    return (_jsx("button", { type: onClick ? 'button' : 'submit', onClick: onClick, "aria-label": label, disabled: busy, className: "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)] transition-opacity duration-200 disabled:opacity-60", children: busy ? _jsx("span", { className: "h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent", "aria-hidden": "true" }) : arrow }));
}
// Grey blocks in the shape of what's coming, gently pulsing.
export function Skeleton({ className = '' }) {
    return _jsx("span", { "aria-hidden": "true", className: `block animate-pulse rounded-[12px] bg-[color-mix(in_srgb,var(--fg)_12%,transparent)] ${className}` });
}
export function CardSkeletons({ n = 4 }) {
    return (_jsx("div", { role: "status", "aria-label": "Loading", className: "grid grid-cols-1 gap-md min-[400px]:grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4", children: Array.from({ length: n }, (_, i) => (_jsxs("div", { className: "flex flex-col overflow-hidden rounded-sm bg-[var(--panel)]", children: [_jsx(Skeleton, { className: "aspect-square w-full rounded-none" }), _jsxs("div", { className: "flex flex-col gap-sm p-md", children: [_jsx(Skeleton, { className: "h-5 w-3/4" }), _jsx(Skeleton, { className: "h-4 w-1/2" })] })] }, i))) }));
}
// Empty and error states: a small pattern tile in the page's colours, a line or two, and at most one action.
export function Message({ tab = 'content', seed, title, children, action, role }) {
    return (_jsxs("div", { role: role, className: "mx-auto flex w-full max-w-[420px] flex-col items-center gap-md py-xl text-center", children: [_jsx("span", { className: "h-24 w-24 overflow-hidden rounded-[28px]", children: _jsx(Pattern, { tab: tab, kind: "message", title: seed, className: "h-24 w-24" }) }), _jsx("h2", { className: "text-[26px] leading-tight font-light tracking-[-0.5px]", children: title }), children && _jsx("div", { className: "text-[var(--fg-2)]", children: children }), action && _jsx("div", { className: "pt-xs", children: action })] }));
}
// A short message that floats above the bottom bar for a couple of seconds, e.g. "Key copied".
// Inverted page colours (--fg on --ground), so it passes the same contrast as the page text.
export function useToast() {
    const [t, setT] = useState(null);
    useEffect(() => {
        if (!t)
            return;
        const h = setTimeout(() => setT(null), 2600);
        return () => clearTimeout(h);
    }, [t]);
    const node = (_jsx("div", { role: "status", "aria-live": "polite", className: "pointer-events-none fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),20px)+110px)] z-40 flex justify-center px-lg", children: t && _jsx("p", { className: "toast rounded-full bg-[var(--fg)] px-lg py-sm text-center font-medium text-[var(--ground)] shadow-[0_6px_24px_rgba(0,0,0,0.3)]", children: t.text }, t.id) }));
    return [node, (text) => setT({ text, id: Date.now() })];
}
