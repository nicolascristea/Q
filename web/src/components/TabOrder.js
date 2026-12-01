import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { TABS } from '../lib/tabs';
import { bigSolid, note } from './ui';
const ROW = 52; // px; every row is the same height so a drag can count rows by distance
const label = (id) => TABS.find((t) => t.id === id)?.label ?? id;
// Full-screen overlay for putting the tabs in your own order: drag a row by its handle (or focus it and use the arrow keys),
// then Save new order. Close leaves the order as it was.
export function TabOrder({ order, onSave, onClose }) {
    const [list, setList] = useState(order);
    const [drag, setDrag] = useState(null);
    const start = useRef({ y: 0, index: 0 });
    const changed = list.some((id, i) => id !== order[i]);
    const moveTo = (id, to) => setList((l) => {
        const n = l.filter((x) => x !== id);
        n.splice(Math.max(0, Math.min(n.length, to)), 0, id);
        return n;
    });
    const down = (e, id) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { y: e.clientY, index: list.indexOf(id) };
        setDrag({ id, dy: 0 });
    };
    const move = (e) => {
        if (!drag)
            return;
        const dy = e.clientY - start.current.y;
        const to = Math.max(0, Math.min(list.length - 1, start.current.index + Math.round(dy / ROW)));
        if (to !== list.indexOf(drag.id))
            moveTo(drag.id, to);
        setDrag({ id: drag.id, dy: dy - (to - start.current.index) * ROW });
    };
    const key = (e, id) => {
        const i = list.indexOf(id);
        if (e.key === 'ArrowUp' && i > 0) {
            e.preventDefault();
            moveTo(id, i - 1);
        }
        if (e.key === 'ArrowDown' && i < list.length - 1) {
            e.preventDefault();
            moveTo(id, i + 1);
        }
    };
    return (_jsxs("div", { "data-page": "account", role: "dialog", "aria-modal": "true", "aria-labelledby": "tab-order-title", className: "fixed inset-0 z-50 flex flex-col bg-[var(--ground)] text-[var(--fg)]", children: [_jsxs("header", { className: "flex items-center justify-between px-md pt-lg", children: [_jsx("h1", { id: "tab-order-title", className: "text-2xl font-medium", children: "Order tabs" }), _jsx("button", { onClick: onClose, "aria-label": "Close without saving", className: "flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]", children: _jsx("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M3 3l10 10M13 3L3 13", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }) }) })] }), _jsx("p", { className: `${note} px-md pt-sm`, children: "Drag a tab up or down. The top one comes first, on the left." }), _jsx("ol", { className: "relative mx-md mt-md flex-1 select-none overflow-y-auto", style: { touchAction: drag ? 'none' : undefined }, children: list.map((id) => {
                    const held = drag?.id === id;
                    return (_jsxs("li", { "data-page": id, style: { height: ROW, transform: held ? `translateY(${drag.dy}px)` : undefined }, className: `relative flex items-center justify-between bg-[var(--ground)] text-[var(--fg)] border-b border-[color-mix(in_srgb,var(--fg-2)_22%,transparent)] px-md
                ${held ? 'z-10 rounded-[10px] shadow-[0_12px_28px_-6px_rgba(0,0,0,.5)]' : 'transition-transform duration-150'}`, children: [_jsx("span", { className: "text-lg", children: label(id) }), _jsx("button", { "aria-label": `Move ${label(id)}. Use the arrow keys, or drag.`, onPointerDown: (e) => down(e, id), onPointerMove: move, onPointerUp: () => setDrag(null), onPointerCancel: () => setDrag(null), onKeyDown: (e) => key(e, id), className: "-mr-sm flex h-11 w-11 cursor-grab touch-none items-center justify-center text-[var(--fg-2)] active:cursor-grabbing", children: _jsx("svg", { width: "20", height: "14", viewBox: "0 0 20 14", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M2 2h16M2 7h16M2 12h16", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }) }) })] }, id));
                }) }), _jsx("div", { className: "px-md pb-xl pt-md", children: _jsx("button", { className: bigSolid, disabled: !changed, onClick: () => onSave(list), children: "Save new order" }) })] }));
}
export const pencil = _jsx("svg", { width: "18", height: "18", viewBox: "0 0 18 18", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M11.5 3.5l3 3M3 15l1-4 8.5-8.5 3 3L7 14l-4 1z", stroke: "currentColor", strokeWidth: "1.6", strokeLinejoin: "round" }) });
