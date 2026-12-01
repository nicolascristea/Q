import { Fragment as _Fragment, jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { inputs } from '../lib/api';
import { clearBacklogRun, resumeBacklog, useBacklogSend } from '../lib/backlog';
import { LogoSpinner, QMark } from './Logo';
const POLL_MS = 20_000;
const SEEN_KEY = 'q-backlog-seen';
// One line at the bottom of the screen while a backlog is on its way: how many are sent, then how many are read,
// and at the end how many things were added and how many screenshots were ignored for having nothing to file.
export function BacklogToast({ onFinished }) {
    const send = useBacklogSend();
    const [server, setServer] = useState(null);
    const [seen, setSeen] = useState(() => { try {
        return localStorage.getItem(SEEN_KEY);
    }
    catch {
        return null;
    } });
    // A send interrupted by a reload carries on when Q opens again.
    useEffect(() => { void resumeBacklog(); }, []);
    const sending = send.phase === 'preparing' || send.phase === 'sending' || send.phase === 'paused';
    const reading = (server?.waiting ?? 0) > 0;
    useEffect(() => {
        let stop = false;
        const tick = () => inputs.backlog().then((b) => { if (!stop)
            setServer(b); }).catch(() => { });
        tick();
        if (!sending && !reading && send.phase !== 'done')
            return () => { stop = true; };
        const t = setInterval(tick, POLL_MS);
        return () => { stop = true; clearInterval(t); };
    }, [sending, reading, send.phase]);
    const finished = !sending && !!server && server.sent > 0 && server.waiting === 0 && server.last_sent_at !== seen;
    useEffect(() => { if (finished)
        onFinished?.(); }, [finished, onFinished]);
    if (!sending && !reading && !finished)
        return null;
    const dismiss = () => {
        const at = server?.last_sent_at ?? '';
        try {
            localStorage.setItem(SEEN_KEY, at);
        }
        catch { /* private mode */ }
        setSeen(at);
        clearBacklogRun();
    };
    const read = server ? server.found + server.ignored + server.failed : 0;
    let line;
    let action = null;
    if (send.phase === 'paused') {
        line = _jsxs(_Fragment, { children: ["Backlog paused at ", send.sent, " of ", send.total, ". ", send.stopped ?? "It carries on when you're back online."] });
        action = _jsx("button", { onClick: () => void resumeBacklog(), className: "shrink-0 font-medium text-[var(--label)]", children: "Try now" });
    }
    else if (sending) {
        line = _jsxs(_Fragment, { children: ["Sending your backlog: ", send.sent, " of ", send.total, ". Keep ", _jsx(QMark, {}), " open."] });
    }
    else if (reading && server) {
        line = _jsxs(_Fragment, { children: ["Reading your backlog: ", read, " of ", server.sent, " done", server.things ? `, ${server.things} things found` : '', "."] });
    }
    else if (server) {
        line = _jsxs(_Fragment, { children: ["Backlog done. ", server.things, " ", server.things === 1 ? 'thing' : 'things', " added to your ", _jsx(QMark, {}), ". ", server.ignored, " ", server.ignored === 1 ? 'screenshot' : 'screenshots', " ignored, with nothing to file.", server.failed ? ` ${server.failed} couldn't be read.` : '', send.stopped ? ` ${send.stopped}` : ''] });
        action = (_jsx("button", { onClick: dismiss, "aria-label": "Close", className: "-m-sm flex h-11 w-11 shrink-0 items-center justify-center", children: _jsx("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" }) }) }));
    }
    return _jsx(ToastView, { spinner: !finished && send.phase !== 'paused', line: line, action: action });
}
// The toast itself, always in the slate colours so it reads the same on every tab.
export function ToastView({ spinner, line, action, className = 'fixed inset-x-md bottom-[calc(env(safe-area-inset-bottom)+92px)] z-30 mx-auto' }) {
    return (_jsxs("div", { "data-page": "account", role: "status", "aria-live": "polite", className: `${className} flex max-w-[520px] items-center gap-md rounded-[22px] bg-[var(--ground)] px-lg py-md text-[var(--fg)] shadow-[0_12px_30px_-8px_rgba(0,0,0,.45)]`, children: [spinner && _jsx(LogoSpinner, { size: 26, label: "Working", className: "shrink-0 text-[var(--label)]" }), _jsx("p", { className: "min-w-0 flex-1 text-sm leading-snug", children: line }), action] }));
}
