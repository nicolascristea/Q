import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { loadServices, mediaLinks } from '../lib/services';
// Watch / Listen / Read: where to find this item, from the services chosen in Settings.
export function MediaLinks({ item }) {
    const section = useMemo(() => mediaLinks(item, loadServices()), [item]);
    if (!section || section.links.length === 0)
        return null;
    return (_jsxs("section", { "aria-label": section.title, className: "flex flex-col gap-sm", children: [_jsx("h3", { className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: section.title }), _jsx("ul", { className: "flex flex-wrap gap-sm", children: section.links.map((l) => (_jsx("li", { children: _jsx("a", { href: l.href, target: "_blank", rel: "noreferrer", className: "flex h-9 items-center rounded-sm px-md text-sm ring-1 ring-[var(--label)] transition-colors duration-200 hover:bg-[var(--panel)]", children: l.label }) }, l.label))) })] }));
}
