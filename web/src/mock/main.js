import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import { SCREENS } from './screens';
// Edge-case mocks: /mock.html lists them, /mock.html?s=<id> draws one at phone size.
// Dev only (vite serves it; the production build only bundles index.html). No API calls.
function Index() {
    document.body.dataset.page = 'account';
    return (_jsxs("main", { className: "mx-auto flex max-w-[640px] flex-col gap-lg px-md py-xl", children: [_jsx("h1", { className: "text-[34px] font-light tracking-[-0.5px]", children: "Q edge cases" }), _jsx("ol", { className: "flex flex-col gap-md", children: SCREENS.map((s, i) => (_jsxs("li", { className: "flex flex-col gap-xs", children: [_jsxs("a", { href: `?s=${s.id}`, className: "text-lg font-medium text-[var(--label)]", children: [i + 1, ". ", s.title] }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: s.scenario })] }, s.id))) })] }));
}
const id = new URLSearchParams(location.search).get('s');
const screen = SCREENS.find((s) => s.id === id);
createRoot(document.getElementById('root')).render(_jsx(StrictMode, { children: screen ? screen.render() : _jsx(Index, {}) }));
