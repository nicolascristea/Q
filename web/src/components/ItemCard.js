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
// "Petaluma, CA" from a full address.
export function shortPlace(item) {
    return item.address?.split(',').slice(-2).join(',').trim() || null;
}
// Cards stay lean: status (where it matters), title, location, and who it's shared with.
// Everything else (category, creator, tags, price) lives in the detail view.
export function ItemCard({ item, onOpen }) {
    // Show who else shared it; on your own shared items, just say where it went.
    const shared = item.shares?.find((s) => !s.mine);
    const mineIn = !shared ? item.shares?.find((s) => s.mine) : undefined;
    const place = shortPlace(item);
    return (_jsx("article", { className: `flex flex-col overflow-hidden rounded-sm bg-[var(--panel)] shadow-inset-subtle transition-opacity duration-200 ${item.status === 'done' ? 'opacity-60' : ''}`, children: _jsxs("button", { onClick: onOpen, className: "text-left", "aria-label": `Open ${item.title}`, children: [item.image_url ? (_jsx(CropImage, { src: item.image_url, className: "w-full" })) : (_jsx("div", { className: "flex aspect-[2/1] w-full items-end bg-[var(--panel)] p-md text-[48px] leading-none font-black tracking-[-2px] text-[var(--fg-2)] opacity-40", "aria-hidden": "true", children: item.title.slice(0, 1) })), _jsxs("div", { className: "flex flex-col gap-xs p-md", children: [_jsx(Status, { item: item }), _jsx("h3", { className: `text-lg leading-6 font-medium ${item.status === 'done' ? 'line-through decoration-1' : ''}`, children: item.title }), place && _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: place }), shared && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: ["Shared by ", shared.by, " in ", shared.group] }), mineIn && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: ["Shared with ", mineIn.group] })] })] }) }));
}
// Only where it matters: Done, an event's date, or when a deal ends.
function Status({ item }) {
    if (item.status === 'done')
        return _jsx("span", { className: "self-start rounded-sm px-sm py-[2px] text-xs font-medium ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]", children: "Done" });
    if (item.kind === 'event')
        return _jsx(WhenBadge, { item: item });
    if (item.expires_at)
        return _jsxs("span", { className: "self-start rounded-sm px-sm py-[2px] text-xs font-medium ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]", children: ["Ends ", shortDate(item.expires_at)] });
    return null;
}
// "Coming up · Dec 9" or "Past · Nov 8" on dated events.
export function WhenBadge({ item }) {
    const w = when(item);
    if (!w)
        return null;
    return (_jsxs("span", { className: `self-start rounded-sm px-sm py-[2px] text-xs font-medium ${w === 'upcoming' ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]'}`, children: [w === 'upcoming' ? 'Coming up' : 'Past', " \u00B7 ", shortDate(item.expires_at)] }));
}
