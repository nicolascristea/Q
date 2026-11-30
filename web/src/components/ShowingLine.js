import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Popover } from './Popover';
const STATUSES = [
    { id: 'to_do', label: 'To Do' }, { id: 'done', label: 'Done' }, { id: 'dismissed', label: 'Skipped' },
];
const link = 'font-medium text-[var(--fg)] underline decoration-1 underline-offset-4 hover:decoration-2';
const menuButton = (label) => (open, toggle) => (_jsx("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: link, children: label }));
// "Showing the To Do queue for Everyone": "To Do" opens the status switcher, "Everyone" the queue switcher.
// In search there is no status, so it reads "Showing results for Everyone". Empty sources means every queue.
export function ShowingLine({ groups, sources, onSources, status, onStatus, count }) {
    const options = [{ id: 'mine', label: 'My queue', short: 'Me' }, ...groups.map((g) => ({ id: g.id, label: g.name, short: g.name }))];
    const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
    const who = all ? 'Everyone' : options.filter((o) => sources.includes(o.id)).map((o) => o.short).join(', ') || 'nobody';
    function toggle(id) {
        const current = all ? options.map((o) => o.id) : sources;
        const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
        onSources(next.length === options.length ? [] : next);
    }
    const statusLabel = STATUSES.find((s) => s.id === status)?.label;
    return (_jsxs("div", { className: "text-sm text-[var(--fg-2)]", children: ["Showing", ' ', status && statusLabel ? (_jsxs(_Fragment, { children: ["the", ' ', _jsx(Popover, { label: "Status", trigger: menuButton(statusLabel), children: (close) => STATUSES.map((s) => (_jsx("button", { onClick: () => { onStatus(s.id); close(); }, "aria-pressed": s.id === status, className: `rounded-sm px-sm py-xs text-left text-base ${s.id === status ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`, children: s.label }, s.id))) }), ' ', "queue"] })) : 'results', ' ', "for", ' ', groups.length > 0 ? (_jsx(Popover, { label: "Queues to show", align: "right", trigger: menuButton(who), children: () => (_jsxs(_Fragment, { children: [options.map((o) => _jsx(Check, { checked: all || sources.includes(o.id), onChange: () => toggle(o.id), children: o.label }, o.id)), !all && _jsx("button", { onClick: () => onSources([]), className: "mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Show everyone" })] })) })) : _jsx("span", { className: "font-medium text-[var(--fg)]", children: "Me" }), _jsxs("span", { className: "ml-xs whitespace-nowrap", children: ["\u00B7 ", count] })] }));
}
