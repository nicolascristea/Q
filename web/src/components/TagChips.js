import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Tags present in these items, most common first, with counts.
export function tagCounts(items) {
    const counts = new Map();
    for (const i of items)
        for (const t of new Set(i.tags))
            counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export function TagChips({ items, selected, onSelect }) {
    const counts = tagCounts(items);
    if (counts.length === 0)
        return null;
    return (_jsx("div", { role: "group", "aria-label": "Filter by tag", className: "-mx-md overflow-x-auto px-md tablet:mx-0 tablet:px-0", children: _jsx("ul", { className: "flex gap-sm whitespace-nowrap tablet:flex-wrap", children: counts.map(([tag, n]) => {
                const on = tag === selected;
                return (_jsx("li", { children: _jsxs("button", { onClick: () => onSelect(on ? null : tag), "aria-pressed": on, className: `h-8 rounded-sm px-md text-sm capitalize transition-colors duration-200 ${on ? 'bg-[var(--fg)] font-medium text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)] hover:bg-[var(--panel)]'}`, children: [tag, " ", _jsx("span", { className: on ? '' : 'text-[var(--fg-2)]', children: n })] }) }, tag));
            }) }) }));
}
