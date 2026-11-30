import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Check, Popover } from './Popover';
// Tags present in these items, most common first, with counts.
export function tagCounts(items) {
    const counts = new Map();
    for (const i of items)
        for (const t of new Set(i.tags))
            counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([value, n]) => ({ value, label: value, n }));
}
// One "Filter" dropdown holding the tab's types (or Products' topics) and the tags, all multi-select.
// Within a group any ticked value matches; a type and a tag together must both match.
export function FilterMenu({ types, typeHeading, tags, pickedTypes, pickedTags, onTypes, onTags }) {
    const showTypes = types.length > 1 || pickedTypes.length > 0;
    if (!showTypes && tags.length === 0)
        return null;
    const count = pickedTypes.length + pickedTags.length;
    const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
    const section = (heading, facets, picked, set, capitalize = false) => (_jsxs("fieldset", { className: "flex flex-col gap-xs", children: [_jsx("legend", { className: "mb-xs text-xs tracking-[0.1em] uppercase text-[var(--label)]", children: heading }), facets.map((f) => (_jsxs(Check, { checked: picked.includes(f.value), onChange: () => set(flip(picked, f.value)), children: [_jsx("span", { className: capitalize ? 'capitalize' : '', children: f.label }), " ", _jsx("span", { className: "text-[var(--fg-2)]", children: f.n })] }, f.value)))] }));
    return (_jsx(Popover, { label: "Filters", trigger: (open, toggle) => (_jsxs("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: `flex h-8 items-center gap-xs rounded-sm px-md text-sm font-medium ${count ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: ["Filter", count ? ` · ${count}` : '', " ", _jsx("span", { "aria-hidden": "true", children: "\u25BE" })] })), children: () => (_jsxs(_Fragment, { children: [showTypes && section(typeHeading, types, pickedTypes, onTypes), showTypes && tags.length > 0 && _jsx("hr", { className: "my-xs border-[var(--fg-2)] opacity-40" }), tags.length > 0 && section('Tags', tags, pickedTags, onTags, true), count > 0 && (_jsx("button", { onClick: () => { onTypes([]); onTags([]); }, className: "mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Clear filters" }))] })) }));
}
