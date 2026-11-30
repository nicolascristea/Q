import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { dayOf, upcomingByMonth } from '../lib/when';
// Upcoming events only, as an agenda: month headings, then one row per event with its date.
export function EventCalendar({ items, onOpen }) {
    const months = upcomingByMonth(items);
    const undated = items.filter((i) => !i.expires_at).length;
    if (months.length === 0) {
        return _jsxs("p", { className: "text-lg text-[var(--fg-2)]", children: ["Nothing coming up.", undated ? ` ${undated} ${undated === 1 ? 'event has' : 'events have'} no date yet.` : ''] });
    }
    return (_jsxs("div", { className: "flex flex-col gap-xl", children: [months.map((m) => (_jsxs("section", { className: "flex flex-col gap-sm", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: m.month }), _jsx("ul", { className: "flex flex-col gap-sm", children: m.items.map((i) => {
                            const d = dayOf(i.expires_at);
                            return (_jsx("li", { children: _jsxs("button", { onClick: () => onOpen(i.id), className: "flex w-full items-center gap-md rounded-sm bg-[var(--panel)] p-md text-left shadow-inset-subtle transition-colors duration-200 hover:ring-1 hover:ring-[var(--fg-2)]", children: [_jsxs("span", { className: "flex w-12 shrink-0 flex-col items-center leading-none", children: [_jsx("span", { className: "text-xs tracking-[0.1em] uppercase text-[var(--label)]", children: d.toLocaleDateString(undefined, { weekday: 'short' }) }), _jsx("span", { className: "text-[32px] font-light tracking-[-1px]", children: d.getDate() })] }), _jsxs("span", { className: "flex min-w-0 flex-col gap-[2px]", children: [_jsx("span", { className: `text-lg leading-6 font-medium ${i.status === 'done' ? 'line-through decoration-1' : ''}`, children: i.title }), (i.address || i.price_text) && (_jsx("span", { className: "truncate text-sm text-[var(--fg-2)]", children: [i.address?.split(',')[0], i.price_text].filter(Boolean).join(' · ') }))] })] }) }, i.id));
                        }) })] }, m.month))), undated > 0 && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: [undated, " ", undated === 1 ? 'event has' : 'events have', " no date, so ", undated === 1 ? 'it isn’t' : 'they aren’t', " on the calendar. Switch to List to see ", undated === 1 ? 'it' : 'them', "."] })] }));
}
