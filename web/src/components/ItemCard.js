import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { CropImage } from './CropImage';
import { shortDate, when } from '../lib/when';
export function meta(item) {
    const parts = [item.creator, item.year, item.price_text, item.address?.split(',').slice(-2).join(',').trim()];
    // Events show their date as a badge instead; deals keep "ends".
    if (item.expires_at && item.kind !== 'event')
        parts.push(`ends ${shortDate(item.expires_at)}`);
    return parts.filter(Boolean).join(' · ');
}
// Cards only open and filter; Done and Skip live in the detail view.
export function ItemCard({ item, onOpen, onTag }) {
    // Show who else shared it; on your own shared items, just say where it went.
    const shared = item.shares?.find((s) => !s.mine);
    const mineIn = !shared ? item.shares?.find((s) => s.mine) : undefined;
    return (_jsxs("article", { className: `flex flex-col overflow-hidden rounded-sm bg-[var(--panel)] shadow-inset-subtle transition-opacity duration-200 ${item.status === 'done' ? 'opacity-60' : ''}`, children: [_jsxs("button", { onClick: onOpen, className: "text-left", "aria-label": `Open ${item.title}`, children: [item.image_url ? (_jsx(CropImage, { src: item.image_url, className: "w-full" })) : (_jsx("div", { className: "flex aspect-[2/1] w-full items-end bg-[var(--panel)] p-md text-[48px] leading-none font-black tracking-[-2px] text-[var(--fg-2)] opacity-40", "aria-hidden": "true", children: item.title.slice(0, 1) })), _jsxs("div", { className: "flex flex-col gap-xs p-md", children: [_jsxs("span", { className: "text-xs tracking-[0.1em] uppercase text-[var(--label)]", children: [item.kind, item.intent ? ` · ${item.intent}` : ''] }), item.kind === 'event' && _jsx(WhenBadge, { item: item }), _jsx("h3", { className: `text-lg leading-6 font-medium ${item.status === 'done' ? 'line-through decoration-1' : ''}`, children: item.title }), meta(item) && _jsx("p", { className: "text-sm leading-4 text-[var(--fg-2)]", children: meta(item) }), shared && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: ["Shared by ", shared.by, " in ", shared.group] }), mineIn && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: ["Shared with ", mineIn.group] })] })] }), item.tags.length > 0 && (_jsx("ul", { className: "flex flex-wrap gap-xs px-md pb-md", children: item.tags.map((t) => (_jsx("li", { children: _jsx("button", { onClick: () => onTag(t), className: "rounded-sm bg-[var(--panel)] px-sm py-[2px] text-xs ring-1 ring-[var(--fg-2)] hover:bg-[var(--fg)] hover:text-[var(--ground)]", children: t }) }, t))) }))] }));
}
// "Coming up · Dec 9" or "Past · Nov 8" on dated events.
export function WhenBadge({ item }) {
    const w = when(item);
    if (!w)
        return null;
    return (_jsxs("span", { className: `self-start rounded-sm px-sm py-[2px] text-xs font-medium ${w === 'upcoming' ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]'}`, children: [w === 'upcoming' ? 'Coming up' : 'Past', " \u00B7 ", shortDate(item.expires_at)] }));
}
