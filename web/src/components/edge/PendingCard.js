import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pattern } from '../Pattern';
import { LogoSpinner } from '../Logo';
// Proposal: what you just added shows up at the front of the right list straight away, before Q has read it,
// so a link or screenshot never seems to vanish. It has the same square as a card. While Q reads, the Q turns
// over a muted pattern. If Q can't make anything of it, the card says so and offers the two things you can do.
export function PendingCard({ tab, source, state, note }) {
    const failed = state !== 'reading';
    return (_jsxs("article", { "aria-busy": !failed, className: "flex flex-col overflow-hidden rounded-sm bg-[var(--panel)] shadow-inset-subtle", children: [_jsxs("div", { className: "relative", children: [_jsx(Pattern, { tab: tab, kind: "pending", title: source, className: `aspect-square w-full ${failed ? 'opacity-30 grayscale' : 'opacity-45'}` }), _jsx("span", { className: "absolute inset-0 flex flex-col items-center justify-center gap-sm", children: failed
                            ? _jsx("span", { className: "flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-2xl text-white", "aria-hidden": "true", children: "?" })
                            : _jsx(LogoSpinner, { size: 44, label: "Reading" }) })] }), _jsxs("div", { className: "flex flex-col gap-xs p-md", children: [_jsx("span", { className: "self-start rounded-sm px-sm py-[2px] text-xs font-medium ring-1 ring-[var(--fg-2)] text-[var(--fg-2)]", children: state === 'reading' ? 'Reading…' : state === 'nothing' ? 'Nothing found' : "Couldn't read" }), _jsx("h3", { className: "truncate text-lg leading-6 font-medium", children: source }), note && _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: note }), failed && (_jsxs("div", { className: "flex gap-lg pt-xs text-sm font-medium", children: [_jsx("button", { className: "text-[var(--label)]", children: state === 'nothing' ? 'Tell Q' : 'Try again' }), _jsx("button", { className: "text-[var(--fg-2)]", children: "Remove" })] }))] })] }));
}
