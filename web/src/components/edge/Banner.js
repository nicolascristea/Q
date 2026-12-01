import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Proposal: one quiet line about the state of the app (offline, a new version, a change to a shared Q).
// It sits in the page flow under the filters, in the panel colour, so it never covers a card.
// An action is accent text on the right, like every other in-row action.
const ICONS = {
    offline: _jsxs(_Fragment, { children: [_jsx("path", { d: "M3 3l18 18" }), _jsx("path", { d: "M8.5 8.6A5.5 5.5 0 0 0 6.6 12 4 4 0 0 0 7 20h10.5M20.6 17.6A4 4 0 0 0 18 11h-.3A6 6 0 0 0 10.8 6.1" })] }),
    update: _jsxs(_Fragment, { children: [_jsx("path", { d: "M20 11a8 8 0 1 0-2.3 5.7" }), _jsx("path", { d: "M20 4v7h-7" })] }),
    people: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "9", cy: "8", r: "3.5" }), _jsx("path", { d: "M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" }), _jsx("circle", { cx: "17", cy: "9", r: "2.5" }), _jsx("path", { d: "M17 14.5c2.3 0 4 1.5 4.6 4" })] }),
    clock: _jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "8.5" }), _jsx("path", { d: "M12 7.5V12l3 2" })] }),
    pin: _jsxs(_Fragment, { children: [_jsx("path", { d: "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" }), _jsx("circle", { cx: "12", cy: "10", r: "2.3" })] }),
    lock: _jsxs(_Fragment, { children: [_jsx("rect", { x: "5", y: "10.5", width: "14", height: "10", rx: "2.5" }), _jsx("path", { d: "M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" })] }),
};
export function Icon({ name, size = 20 }) {
    return (_jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", className: "shrink-0", children: ICONS[name] }));
}
export function Banner({ icon, children, action, onAction, onDismiss, role = 'status' }) {
    return (_jsxs("div", { role: role, className: "flex items-start gap-md rounded-[20px] bg-[var(--panel)] px-lg py-md shadow-inset-subtle", children: [_jsx("span", { className: "pt-[2px] text-[var(--label)]", children: _jsx(Icon, { name: icon }) }), _jsx("div", { className: "min-w-0 flex-1 text-sm leading-relaxed", children: children }), action && _jsx("button", { onClick: onAction, className: "shrink-0 text-sm font-medium text-[var(--label)]", children: action }), onDismiss && (_jsx("button", { onClick: onDismiss, "aria-label": "Dismiss", className: "-m-xs shrink-0 p-xs text-[var(--fg-2)]", children: _jsx("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" }) }) }))] }));
}
