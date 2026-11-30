import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Check, Popover } from './Popover';
// One "Filter" dropdown holding the tab's types (or Products' topics), multi-select: any ticked value matches.
// Types come from the daily run and sit under the item's kind, so they read the same across every pile.
// Tags stay on the cards and in search, but no longer have their own filter section.
export function FilterMenu({ types, heading, picked, onChange }) {
    if (types.length <= 1 && picked.length === 0)
        return null;
    const flip = (v) => onChange(picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v]);
    return (_jsx(Popover, { label: "Filters", trigger: (open, toggle) => (_jsxs("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: `flex h-8 items-center gap-xs rounded-sm px-md text-sm font-medium ${picked.length ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: ["Filter", picked.length ? ` · ${picked.length}` : '', " ", _jsx("span", { "aria-hidden": "true", children: "\u25BE" })] })), children: () => (_jsxs(_Fragment, { children: [_jsxs("fieldset", { className: "flex flex-col gap-xs", children: [_jsx("legend", { className: "mb-xs text-xs tracking-[0.1em] uppercase text-[var(--label)]", children: heading }), types.map((f) => (_jsxs(Check, { checked: picked.includes(f.value), onChange: () => flip(f.value), children: [f.label, " ", _jsx("span", { className: "text-[var(--fg-2)]", children: f.n })] }, f.value)))] }), picked.length > 0 && (_jsx("button", { onClick: () => onChange([]), className: "mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Clear filters" }))] })) }));
}
