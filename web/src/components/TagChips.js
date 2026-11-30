import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Tags present in these items, most common first, with counts.
export function tagCounts(items) {
    const counts = new Map();
    for (const i of items)
        for (const t of new Set(i.tags))
            counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
// One row of chips under the filters: the tab's types (or Products' topics) first, then tags.
// Tap a chip to filter, tap it again to clear. A type and a tag can be on at the same time.
export function TagChips({ items, selected, onSelect, types = [], selectedType = null, onType, typeLabel = 'Filter by type' }) {
    const counts = tagCounts(items);
    const showTypes = types.length > 1 || selectedType != null;
    if (counts.length === 0 && !showTypes)
        return null;
    return (_jsx("div", { className: "-mx-md overflow-x-auto px-md tablet:mx-0 tablet:px-0", children: _jsxs("div", { className: "flex items-center gap-sm whitespace-nowrap tablet:flex-wrap", children: [showTypes && (_jsx("ul", { role: "group", "aria-label": typeLabel, className: "contents", children: types.map(({ value, label, n }) => {
                        const on = value === selectedType;
                        return (_jsx("li", { children: _jsxs("button", { onClick: () => onType?.(on ? null : value), "aria-pressed": on, className: `h-8 rounded-sm px-md text-sm font-medium transition-colors duration-200 ${on ? 'bg-[var(--label)] text-[var(--ground)]' : 'bg-[var(--panel)] hover:ring-1 hover:ring-[var(--fg-2)]'}`, children: [label, " ", _jsx("span", { className: on ? '' : 'font-normal text-[var(--fg-2)]', children: n })] }) }, value));
                    }) })), showTypes && counts.length > 0 && _jsx("span", { "aria-hidden": true, className: "mx-xs h-6 w-px shrink-0 bg-[var(--fg-2)] opacity-50" }), counts.length > 0 && (_jsx("ul", { role: "group", "aria-label": "Filter by tag", className: "contents", children: counts.map(([tag, n]) => {
                        const on = tag === selected;
                        return (_jsx("li", { children: _jsxs("button", { onClick: () => onSelect(on ? null : tag), "aria-pressed": on, className: `h-8 rounded-sm px-md text-sm capitalize transition-colors duration-200 ${on ? 'bg-[var(--fg)] font-medium text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)] hover:bg-[var(--panel)]'}`, children: [tag, " ", _jsx("span", { className: on ? '' : 'text-[var(--fg-2)]', children: n })] }) }, tag));
                    }) }))] }) }));
}
