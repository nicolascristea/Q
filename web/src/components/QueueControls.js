import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { SORTS } from '../lib/queue';
// "Showing: Mine, Family ▾" multi-select, plus a sort menu. Empty selection means every queue.
export function QueueControls({ groups, sources, sort, onSources, onSort }) {
    const [open, setOpen] = useState(false);
    const box = useRef(null);
    const options = [{ id: 'mine', label: 'My queue' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
    const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
    const picked = all ? 'Everything' : options.filter((o) => sources.includes(o.id)).map((o) => o.label).join(', ') || 'Nothing';
    useEffect(() => {
        if (!open)
            return;
        const close = (e) => { if (!box.current?.contains(e.target))
            setOpen(false); };
        const esc = (e) => { if (e.key === 'Escape')
            setOpen(false); };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
    }, [open]);
    function toggle(id) {
        const current = all ? options.map((o) => o.id) : sources;
        const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
        onSources(next.length === options.length ? [] : next);
    }
    return (_jsxs("div", { className: "flex flex-wrap items-center gap-sm", children: [groups.length > 0 && (_jsxs("div", { ref: box, className: "relative", children: [_jsxs("button", { onClick: () => setOpen(!open), "aria-expanded": open, "aria-haspopup": "true", "aria-label": "Queues to show", className: "flex h-8 max-w-[260px] items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]", children: [_jsx("span", { className: "hidden text-[var(--fg-2)] tablet:inline", children: "Showing" }), _jsx("span", { className: "truncate font-medium", children: picked }), _jsx("span", { "aria-hidden": "true", children: "\u25BE" })] }), open && (_jsxs("fieldset", { className: "absolute left-0 z-10 mt-xs flex min-w-[220px] flex-col gap-xs rounded-sm bg-[var(--ground)] p-md shadow-[10px_10px_30px_0px_rgba(0,0,0,0.25)] ring-1 ring-[var(--fg-2)]", children: [_jsx("legend", { className: "sr-only", children: "Queues to show" }), options.map((o) => (_jsxs("label", { className: "flex cursor-pointer items-center gap-sm py-[2px]", children: [_jsx("input", { type: "checkbox", checked: all || sources.includes(o.id), onChange: () => toggle(o.id), className: "h-4 w-4 accent-[var(--fg)]" }), o.label] }, o.id))), !all && _jsx("button", { onClick: () => onSources([]), className: "mt-xs self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Show everything" })] }))] })), _jsxs("label", { className: "flex h-8 items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]", children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "Sort" }), _jsx("select", { value: sort, onChange: (e) => onSort(e.target.value), className: "bg-transparent font-medium outline-none", children: SORTS.map((s) => _jsx("option", { value: s.id, children: s.label }, s.id)) })] })] }));
}
