import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Popover } from './Popover';
import { countOf } from '../lib/tabs';
const menuButton = (label) => (open, toggle) => (_jsxs("button", { onClick: toggle, "aria-expanded": open, "aria-haspopup": "true", className: "inline-flex items-center gap-[3px] font-medium text-[var(--fg)]", children: [label, _jsx("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) })] }));
// "Your Q has 42 places to visit" / "3 Qs have …". The Qs lead, so their menu sits at the left, away from Sort. The Qs open a picker where every Q starts ticked
// (a blended list) and you untick the ones to hide. Empty sources means every Q; ['-'] means none.
export function ShowingLine({ groups, sources, onSources, count, tab }) {
    const options = [{ id: 'mine', label: 'Your Q' }, ...groups.map((g) => ({ id: g.id, label: g.name }))];
    const all = sources.length === 0 || options.every((o) => sources.includes(o.id));
    const picked = all ? options : options.filter((o) => sources.includes(o.id));
    const from = picked.length === 0 ? 'No Qs' : picked.length > 1 ? `${picked.length} Qs` : picked[0].id === 'mine' ? 'Your Q' : picked[0].label;
    const verb = picked.length === 1 ? 'has' : 'have';
    const phrase = countOf(count, tab);
    return (_jsxs("div", { className: "text-sm text-[var(--fg-2)]", children: [groups.length > 0 ? (_jsx(Popover, { label: "Which Qs to show", trigger: menuButton(from), children: () => (_jsx(_Fragment, { children: options.map((o) => {
                        // Every Q starts ticked (a blended list); untick the ones you don't want to see.
                        const on = all || sources.includes(o.id);
                        const flip = () => {
                            const cur = all ? options.map((x) => x.id) : sources.filter((x) => x !== '-');
                            const next = on ? cur.filter((x) => x !== o.id) : [...cur, o.id];
                            onSources(next.length === options.length ? [] : next.length === 0 ? ['-'] : next);
                        };
                        return (_jsxs("button", { onClick: flip, "aria-pressed": on, className: "flex h-11 min-w-[220px] items-center justify-between gap-lg rounded-[14px] px-md text-left text-base hover:bg-[var(--panel)]", children: [o.label, on && _jsx("svg", { width: "16", height: "16", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", className: "text-[var(--label)]", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) })] }, o.id));
                    }) })) })) : 'Your Q', ' ', groups.length > 0 ? verb : 'has', ' ', phrase] }));
}
