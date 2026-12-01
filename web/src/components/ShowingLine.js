import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Check, Popover } from './Popover';
import { countOf } from '../lib/tabs';
const STATUSES = [
    { id: 'to_do', label: 'To do' }, { id: 'done', label: 'Done' }, { id: 'dismissed', label: 'Skipped' },
];
const link = 'font-medium text-[var(--fg)] underline decoration-1 underline-offset-4 hover:decoration-2';
const menuButton = (label) => (open, toggle) => (_jsx("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: link, children: label }));
// "Showing 42 places to visit from your Q" / "… from 3 Qs". The count opens the status switcher
// (to do, done, skipped) and the Qs open the queue switcher. In search there is no status. Empty sources means every Q.
export function ShowingLine({ groups, sources, onSources, status, onStatus, count, tab }) {
    const options = [{ id: 'mine', label: 'Your Q' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
    const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
    const picked = all ? options : options.filter((o) => sources.includes(o.id));
    const from = picked.length === 0 ? 'no Qs' : picked.length > 1 ? `${picked.length} Qs` : picked[0].id === 'mine' ? 'your Q' : picked[0].label;
    function toggle(id) {
        const current = all ? options.map((o) => o.id) : sources;
        const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
        onSources(next.length === options.length ? [] : next);
    }
    const phrase = countOf(count, tab, status === 'done' ? 'done' : status === 'dismissed' ? 'skipped' : undefined);
    return (_jsxs("div", { className: "text-sm text-[var(--fg-2)]", children: ["Showing", ' ', status ? (_jsx(Popover, { label: "Status", trigger: menuButton(phrase), children: (close) => STATUSES.map((s) => (_jsx("button", { onClick: () => { onStatus(s.id); close(); }, "aria-pressed": s.id === status, className: `rounded-sm px-sm py-xs text-left text-base ${s.id === status ? 'bg-[var(--fg)] text-[var(--ground)]' : 'hover:bg-[var(--panel)]'}`, children: s.label }, s.id))) })) : phrase, ' ', "from", ' ', groups.length > 0 ? (_jsx(Popover, { label: "Which Qs to show", align: "right", trigger: menuButton(from), children: () => (_jsxs(_Fragment, { children: [options.map((o) => _jsx(Check, { checked: all || sources.includes(o.id), onChange: () => toggle(o.id), children: o.label }, o.id)), !all && _jsx("button", { onClick: () => onSources([]), className: "mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Show all Qs" })] })) })) : 'your Q'] }));
}
