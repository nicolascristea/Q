import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { QMark } from './Logo';
import { useEffect, useRef, useState } from 'react';
import { inputs } from '../lib/api';
const STATUS = {
    new: 'Waiting to be read',
    processing: 'Being read',
    done: 'In your Q',
    no_items: 'Nothing found',
    error: "Couldn't read",
};
// Things shared from another app arrive via the service worker, which parks them in a cache (see public/sw.js).
async function takeShared() {
    if (!('caches' in window))
        return null;
    const cache = await caches.open('q-share');
    const metaRes = await cache.match('/shared/meta');
    if (!metaRes)
        return null;
    const meta = await metaRes.json();
    const files = [];
    for (let i = 0; i < meta.count; i++) {
        const r = await cache.match(`/shared/${i}`);
        if (!r)
            continue;
        const blob = await r.blob();
        files.push(new File([blob], decodeURIComponent(r.headers.get('x-name') ?? `shared-${i}`), { type: blob.type }));
    }
    for (const key of await cache.keys())
        await cache.delete(key);
    return { files, text: [meta.url, meta.text, meta.title].filter(Boolean).join(' ') };
}
export function Add({ fromShare }) {
    const [link, setLink] = useState('');
    const [note, setNote] = useState('');
    const [files, setFiles] = useState([]);
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState('');
    const [recent, setRecent] = useState([]);
    const [left, setLeft] = useState(null);
    const picker = useRef(null);
    const load = () => inputs.recent().then((r) => { setRecent(r.captures); setLeft(r.remaining_today); }).catch((e) => setMsg(e.message));
    useEffect(() => { load(); }, []);
    useEffect(() => {
        if (!fromShare)
            return;
        takeShared().then((s) => {
            if (!s)
                return;
            setFiles(s.files);
            setLink(s.text);
            history.replaceState(null, '', '/');
        });
    }, [fromShare]);
    async function send(e) {
        e.preventDefault();
        if (!link.trim() && files.length === 0) {
            setMsg('Add a screenshot or paste a link.');
            return;
        }
        setBusy(true);
        setMsg('');
        const form = new FormData();
        if (link.trim())
            form.set('text', link.trim());
        if (note.trim())
            form.set('note', note.trim());
        files.forEach((f) => form.append('file', f));
        try {
            const r = await inputs.add(form);
            const dupes = r.results.filter((x) => x.status === 'already_caught').length;
            const problems = r.results.filter((x) => x.error).map((x) => x.error);
            setMsg([
                r.queued ? `Added ${r.queued} to your Q. ${r.queued === 1 ? 'It' : 'They'}'ll show up in a few minutes.` : '',
                dupes ? `${dupes} ${dupes === 1 ? 'was' : 'were'} already in Q, so ${dupes === 1 ? "it's" : "they're"} in your Q now.` : '',
                ...problems,
            ].filter(Boolean).join(' '));
            setLink('');
            setNote('');
            setFiles([]);
            if (picker.current)
                picker.current.value = '';
            load();
        }
        catch (err) {
            setMsg(err.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("section", { className: "flex max-w-[600px] flex-col gap-xl", children: [_jsxs("form", { onSubmit: send, className: "flex flex-col gap-md", children: [_jsxs("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: ["Add to your ", _jsx(QMark, { weight: "light" })] }), _jsxs("p", { className: "text-[var(--fg-2)]", children: ["Something to read, watch, listen to or visit: a screenshot of a post, or a link to a film, book or place. For Instagram, send a screenshot: ", _jsx(QMark, {}), " can't open Instagram links without signing in."] }), _jsx("label", { htmlFor: "add-files", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Screenshots" }), _jsx("input", { id: "add-files", ref: picker, type: "file", accept: "image/*", multiple: true, onChange: (e) => setFiles([...(e.target.files ?? [])].slice(0, 20)), className: "rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle file:mr-md file:rounded-sm file:border-0 file:bg-[var(--fg)] file:px-md file:py-xs file:text-[var(--ground)]" }), files.length > 0 && (_jsx("ul", { className: "flex flex-wrap gap-sm", children: files.map((f, i) => (_jsx("li", { children: _jsx("img", { src: URL.createObjectURL(f), alt: "", className: "h-20 w-20 rounded-sm object-cover" }) }, i))) })), _jsx("label", { htmlFor: "add-link", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Link" }), _jsx("input", { id: "add-link", value: link, onChange: (e) => setLink(e.target.value), inputMode: "url", placeholder: "https://letterboxd.com/film/\u2026", className: "h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" }), _jsx("label", { htmlFor: "add-note", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Note (optional)" }), _jsx("input", { id: "add-note", value: note, onChange: (e) => setNote(e.target.value), placeholder: "Dea says the ramen is worth the queue", className: "h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" }), _jsx("button", { disabled: busy, className: "h-10 rounded-sm bg-[var(--fg)] font-medium text-[var(--ground)] disabled:opacity-60", children: busy ? 'Adding…' : files.length > 1 ? `Add ${files.length} screenshots` : _jsxs(_Fragment, { children: ["Add to your ", _jsx(QMark, { weight: "medium", scale: 1.25 })] }) }), left !== null && _jsxs("p", { className: "text-sm text-[var(--fg-2)]", children: ["You can add ", left, " more today."] }), msg && _jsx("p", { role: "status", children: msg })] }), recent.length > 0 && (_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Recently added" }), _jsx("ul", { className: "flex flex-col gap-sm", children: recent.map((c) => (_jsxs("li", { className: "flex items-center gap-md rounded-sm bg-[var(--panel)] p-sm shadow-inset-subtle", children: [c.image_url
                                    ? _jsx("img", { src: c.image_url, alt: "", className: "h-12 w-12 shrink-0 rounded-sm object-cover" })
                                    : _jsx("span", { className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-sm text-[var(--fg-2)] ring-1 ring-[var(--fg-2)]", children: "\u2197" }), _jsx("span", { className: "min-w-0 flex-1 truncate", children: c.ig_post_url ?? c.note ?? 'Screenshot' }), _jsxs("span", { className: "shrink-0 text-sm text-[var(--fg-2)]", children: [STATUS[c.status], c.status === 'done' && c.items ? ` · ${c.items} ${c.items === 1 ? 'thing' : 'things'}` : ''] })] }, c.id))) })] }))] }));
}
