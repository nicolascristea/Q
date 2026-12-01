import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Proposal: a choice that needs more than "tap again" (it touches other people, or can't be undone) rises from
// the bottom as a short sheet in the menu colour, like the menus that hang off the filter pills.
// The safe choice is always last and always there, so a thumb at the bottom of the screen backs out.
export function ConfirmSheet({ title, children, actions }) {
    const cls = {
        primary: 'bg-[var(--fg)] text-[var(--ground)]',
        secondary: 'ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]',
        quiet: 'text-[var(--fg-2)]',
    };
    return (_jsxs("div", { className: "fixed inset-0 z-40", children: [_jsx("div", { className: "absolute inset-0 bg-black/45", "aria-hidden": "true" }), _jsxs("div", { role: "alertdialog", "aria-modal": "true", "aria-label": typeof title === 'string' ? title : undefined, className: "absolute inset-x-0 bottom-0 mx-auto flex max-w-[560px] flex-col gap-lg rounded-t-[32px] bg-[color-mix(in_srgb,var(--ground)_80%,black)] px-lg pt-md pb-[max(env(safe-area-inset-bottom),28px)] shadow-[0_-18px_40px_rgba(0,0,0,.35)]", children: [_jsx("span", { className: "mx-auto h-[5px] w-10 rounded-full bg-[var(--fg)] opacity-25", "aria-hidden": "true" }), _jsx("h2", { className: "text-[28px] leading-tight font-light tracking-[-0.5px]", children: title }), children && _jsx("div", { className: "flex flex-col gap-md leading-relaxed text-[var(--fg-2)]", children: children }), _jsx("div", { className: "flex flex-col gap-sm pt-xs", children: actions.map((a) => (_jsx("button", { onClick: a.onClick, className: `flex h-14 w-full items-center justify-center rounded-full text-lg font-medium ${cls[a.kind ?? 'secondary']}`, children: a.label }, a.label))) })] })] }));
}
