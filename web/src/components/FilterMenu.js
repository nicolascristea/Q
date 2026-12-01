import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from 'react';
import { Popover } from './Popover';
// Every tab has one "Filter" dropdown, even an empty one, holding the tab's types (or, in Products, Apps and Tips, their topics), multi-select: any ticked value matches.
// Types come from the daily run and sit under the item's kind, so they read the same across every pile.
// Tags stay on the cards and in search, but no longer have their own filter section.
export function FilterMenu({ types, heading, plural: pluralName, picked, onChange }) {
    // Nothing picked means every type is on. Unticking one from "all" keeps the rest; ['-'] means none.
    const all = picked.length === 0;
    const isOn = (v) => all || picked.includes(v);
    const flip = (v) => {
        const current = all ? types.map((t) => t.value) : picked.filter((x) => x !== '-');
        const next = current.includes(v) ? current.filter((x) => x !== v) : [...current, v];
        onChange(next.length === types.length ? [] : next.length === 0 ? ['-'] : next);
    };
    // Long-press a type to show only that one, whether it was on or off. The tap that ends the press is ignored.
    const timer = useRef(undefined);
    const held = useRef(false);
    const press = (v) => { held.current = false; timer.current = window.setTimeout(() => { held.current = true; navigator.vibrate?.(10); onChange(types.length === 1 ? [] : [v]); }, 450); };
    const release = () => window.clearTimeout(timer.current);
    const plural = pluralName ?? (heading === 'Topic' ? 'topics' : 'types');
    const shown = picked.filter((x) => x !== '-');
    return (_jsx(Popover, { label: "Filters", trigger: (open, toggle) => (_jsxs("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: "flex h-11 items-center gap-xs px-lg text-sm font-medium", children: [all ? `All ${plural}` : shown.length === 0 ? `No ${plural}` : shown.length === 1 ? (types.find((t) => t.value === shown[0])?.label ?? shown[0]) : `${shown.length} ${plural}`, _jsx("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) })] })), children: () => (_jsxs("div", { className: "flex flex-col", children: [_jsxs("button", { onClick: () => onChange(all ? ['-'] : []), "aria-pressed": all, className: "flex h-11 items-center justify-between gap-lg rounded-[14px] px-md text-left text-base font-medium hover:bg-[var(--panel)]", children: [`All ${plural}`, all && _jsx("svg", { width: "16", height: "16", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", className: "text-[var(--label)]", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) })] }), _jsx("span", { className: "divider", "aria-hidden": "true" }), types.map((f) => {
                    const on = isOn(f.value);
                    return (_jsxs("button", { "aria-pressed": on, onClick: () => { if (held.current) {
                            held.current = false;
                            return;
                        } flip(f.value); }, onPointerDown: () => press(f.value), onPointerUp: release, onPointerLeave: release, onPointerCancel: release, onContextMenu: (e) => e.preventDefault(), className: "flex h-11 min-w-[220px] select-none [-webkit-touch-callout:none] items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]", children: [_jsxs("span", { className: "flex items-baseline gap-sm", children: [f.label, _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: f.n })] }), on && _jsx("svg", { width: "16", height: "16", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", className: "text-[var(--label)]", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) })] }, f.value));
                }), types.length === 0 && _jsx("p", { className: "px-md pb-xs pt-sm text-sm text-[var(--fg-2)]", children: "Nothing here yet. Types show up as things land in this tab." }), types.length > 1 && _jsxs("p", { className: "px-md pb-xs pt-sm text-sm text-[var(--fg-2)]", children: ["Press and hold a ", heading.toLowerCase(), " to show only that one."] })] })) }));
}
