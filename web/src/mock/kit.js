import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect } from 'react';
import { TABS, countOf } from '../lib/tabs';
import { Logo } from '../components/Logo';
import { Avatar, GroupsButton, HelpButton } from '../components/TopBarIcons';
import { BottomNav } from '../components/BottomNav';
import { Pattern } from '../components/Pattern';
import { OnImage } from '../components/ItemCard';
// Static pieces of the Q screens, for the edge-case mocks only. Nothing here talks to the Q API.
const noop = () => { };
export function item(id, title, tab, extra = {}) {
    return {
        id, kind: 'place', intent: null, title, creator: null, year: null, url: null, links: {}, address: null, topics: [], subtype: null,
        expires_at: null, price_text: null, in_library: false, status: 'to_do', tags: [], saved: true, private: false, added_by_me: true,
        shares: null, times_seen: 1, last_seen: null, image_url: null, tab, ...extra,
    };
}
export const family = { group: 'Family', group_id: 'g1', by: 'Teo', mine: false, note: null, at: '2026-11-28' };
// Sets the page colours the way App does (data-page on body).
export function Page({ page, children, list = true }) {
    useEffect(() => { document.body.dataset.page = page; }, [page]);
    return (_jsx("div", { className: `mx-auto flex max-w-[1400px] flex-col gap-xl px-md py-lg ${list ? 'pb-[140px]' : ''}`, children: children }));
}
export function TopBar({ groups = false, help = false }) {
    return (_jsxs("header", { className: "grid grid-cols-[1fr_auto_1fr] items-center", children: [_jsx("span", { className: "justify-self-start", children: _jsx(HelpButton, { onClick: noop, current: help }) }), _jsx("span", { className: "leading-none", children: _jsx(Logo, { size: 36 }) }), _jsxs("span", { className: "flex items-center gap-xs justify-self-end", children: [_jsx(GroupsButton, { onClick: noop, current: groups }), _jsx("span", { className: "ml-xs", children: _jsx(Avatar, { text: "NC", name: "Nick Cristea", onProfile: noop }) })] })] }));
}
export function CloseBar() {
    return (_jsx("header", { className: "flex items-center justify-end", children: _jsx("span", { className: "flex h-10 w-10 items-center justify-center rounded-full bg-[var(--panel)]", children: _jsx("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" }) }) }) }));
}
export function Tabs({ active }) {
    return (_jsx("nav", { "aria-label": "Tabs", className: "-mx-md overflow-hidden px-md", children: _jsx("ul", { className: "flex gap-lg whitespace-nowrap", children: TABS.map((t) => (_jsx("li", { children: _jsx("span", { className: `pb-xs text-lg ${t.id === active ? 'border-b-2 border-[var(--label)] font-medium' : 'text-[var(--fg-2)]'}`, children: t.label }) }, t.id))) }) }));
}
const caret = _jsx("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) });
export function Pills({ left = 'All types', right = 'Any distance', third }) {
    return (_jsxs("div", { className: "seg", children: [_jsx("span", { children: _jsxs("button", { className: "flex h-11 items-center justify-center gap-xs text-base font-medium", children: [left, caret] }) }), _jsx("span", { children: _jsxs("button", { className: "flex h-11 items-center justify-center gap-xs text-base font-medium", children: [right, caret] }) }), third && _jsx("span", { children: third })] }));
}
export function Showing({ n, tab, from = '3 Qs' }) {
    return (_jsxs("div", { className: "menu-row", children: [_jsxs("div", { className: "text-sm text-[var(--fg-2)]", children: ["Showing ", countOf(n, tab), " from ", _jsxs("span", { className: "inline-flex items-center gap-[3px] font-medium text-[var(--fg)]", children: [from, caret] })] }), _jsxs("span", { className: "flex h-8 shrink-0 items-center gap-xs text-sm font-medium", children: ["Newest first", caret] })] }));
}
// The sticky list header: top bar, tabs, the filter pill and the Showing line.
export function ListHead({ tab, n, pills, below }) {
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex flex-col gap-lg", children: [_jsx(TopBar, {}), _jsx(Tabs, { active: tab })] }), _jsxs("div", { className: "flex flex-col gap-xl", children: [_jsx("div", { className: "flex flex-wrap items-center gap-sm py-md", children: pills ?? _jsx(Pills, {}) }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx(Showing, { n: n, tab: tab }), below] })] })] }));
}
export function Grid({ children }) {
    return _jsx("div", { className: "grid grid-cols-1 gap-md min-[400px]:grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4", children: children });
}
export function Nav() {
    return _jsx(BottomNav, { searching: false, query: "", onQuery: noop, onSearchOpen: noop, onSearch: noop, onClose: noop, onAdd: noop });
}
// The top of the item detail sheet: picture, who shared it, title, byline, place and the main actions.
export function DetailTop({ it, byline, actions }) {
    const shared = it.shares?.find((s) => !s.mine);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "relative -mx-md -mt-lg", children: [_jsx(Pattern, { tab: it.tab, kind: it.kind, title: it.title, className: "h-[300px] w-full" }), shared && _jsxs(OnImage, { big: true, children: ["Shared by ", shared.by, " in ", shared.group, " Q"] }), _jsx("span", { className: "absolute top-[12px] right-md flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white", children: _jsx("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" }) }) })] }), _jsxs("div", { className: "flex flex-col gap-sm px-xs", children: [_jsx("h1", { className: "text-[34px] leading-tight font-light tracking-[-0.5px]", children: it.title }), byline && _jsx("p", { className: "text-lg text-[var(--fg-2)]", children: byline }), it.address && _jsxs("p", { className: "flex items-center gap-sm text-lg text-[var(--fg-2)]", children: [_jsxs("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", stroke: "currentColor", strokeWidth: "1.8", children: [_jsx("path", { d: "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" }), _jsx("circle", { cx: "12", cy: "10", r: "2.3" })] }), it.address] })] }), actions && _jsx("div", { className: "flex gap-sm px-xs", children: actions })] }));
}
export const bigPrimary = 'flex h-14 flex-1 items-center justify-center rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)]';
export const bigSecondary = 'flex h-14 flex-1 items-center justify-center rounded-full text-lg font-medium ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]';
// Full-width versions for buttons stacked one above the other.
export const bigFull = 'flex h-14 w-full items-center justify-center rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)]';
export const bigFullOutline = 'flex h-14 w-full items-center justify-center rounded-full text-lg font-medium ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]';
export const label = 'px-xs text-sm tracking-[0.12em] uppercase text-[var(--label)]';
