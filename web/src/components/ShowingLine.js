import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Popover } from './Popover';
const STATUSES = [
    { id: 'to_do', label: 'to do' }, { id: 'done', label: 'done' }, { id: 'dismissed', label: 'skipped or deleted' },
];
const link = 'font-medium text-[var(--fg)] underline decoration-1 underline-offset-4 hover:decoration-2';
// "Showing everything to do": "everything" opens the queue switcher, "to do" the status switcher.
// Empty sources means every queue.
export function ShowingLine({ groups, sources, onSources, status, onStatus, count }) {
    const options = [{ id: 'mine', label: 'My queue' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
    const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
    const picked = all ? 'everything' : options.filter((o) => sources.includes(o.id)).map((o) => o.label).join(', ') || 'nothing';
    function toggle(id) {
        const current = all ? options.map((o) => o.id) : sources;
        const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
        onSources(next.length === options.length ? [] : next);
    }
    const statusLabel = STATUSES.find((s) => s.id === status)?.label;
    return (_jsxs("div", { className: "text-sm text-[var(--fg-2)]", children: ["Showing", ' ', groups.length > 0 ? (_jsx(Popover, { label: "Queues to show", trigger: (open, t) => (_jsx("button", { onClick: t, "aria-expanded": open, "aria-haspopup": "true", className: link, children: picked })), children: () => (_jsxs(_Fragment, { children: [options.map((o) => _jsx(Check, { checked: all || sources.includes(o.id), onChange: () => toggle(o.id), children: o.label }, o.id)), !all && _jsx("button", { onClick: () => onSources([]), className: "mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Show everything" })] })) })) : _jsx("span", { className: "font-medium text-[var(--fg)]", children: "everything" }), status && statusLabel && (_jsxs(_Fragment, { children: [' ', _jsx(Popover, { label: "Status", trigger: (open, t) => (_jsx("button", { onClick: t, "aria-expanded": open, "aria-haspopup": "true", className: link, children: statusLabel })), children: (close) => STATUSES.map((s) => (_jsx("button", { onClick: () => { onStatus(s.id); close(); }, "aria-pressed": s.id === status, className: `rounded-sm px-sm py-xs text-left text-base first-letter:uppercase ${s.id === status ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`, children: s.label }, s.id))) })] })), _jsxs("span", { className: "ml-sm", children: ["\u00B7 ", count] })] }));
}
