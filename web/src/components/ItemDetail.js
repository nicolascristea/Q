import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, groups as groupsApi } from '../lib/api';
import { OnImage, Status } from './ItemCard';
import { CropImage } from './CropImage';
import { KINDS } from '../lib/kinds';
import { Pattern } from './Pattern';
import { loadServices, mediaLinks } from '../lib/services';
// A phone-first sheet: picture, the essentials, one main action, then links, sharing, where it was seen and details.
// Full screen on phones, a centred card from tablet up.
export function ItemDetail({ id, onClose, onChanged }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [tagDraft, setTagDraft] = useState('');
    const [addingTag, setAddingTag] = useState(false);
    const [groups, setGroups] = useState([]);
    const dialog = useRef(null);
    useEffect(() => { dialog.current?.showModal(); }, []);
    useEffect(() => { api.item(id).then(setData).catch((e) => setError(e.message)); }, [id]);
    useEffect(() => { groupsApi.list().then((r) => setGroups(r.groups)).catch(() => setGroups([])); }, []);
    async function act(fn) {
        try {
            await fn();
            setData(await api.item(id));
            onChanged();
        }
        catch (e) {
            setError(e.message);
        }
    }
    const close = () => dialog.current?.close();
    const item = data?.item;
    const sightings = data?.sightings ?? [];
    const hero = item?.image_url ?? sightings.find((s) => s.image_url)?.image_url ?? null;
    // Every way out of Q in one place: the thing's own links, then where to watch, listen or read it.
    const media = useMemo(() => (item ? mediaLinks(item, loadServices()) : null), [item]);
    const links = item ? [
        ...Object.entries({ ...(item.url ? { open: item.url } : {}), ...item.links }).map(([k, href]) => ({ label: linkLabel(k), href })),
        ...(media?.links ?? []),
    ] : [];
    const byline = item ? [item.creator, item.year, item.price_text].filter(Boolean).join(' · ') : '';
    const notes = item?.shares?.filter((s) => !s.mine && s.note) ?? [];
    const sharedBy = item?.shares?.filter((s) => !s.mine) ?? [];
    return (_jsxs("dialog", { ref: dialog, onClose: onClose, className: "sheet m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-[var(--ground)] p-0 text-[var(--fg)] backdrop:bg-black/60 tablet:m-auto tablet:h-auto tablet:max-h-[90vh] tablet:w-[560px] tablet:rounded-lg tablet:shadow-[20px_20px_40px_0px_rgba(0,0,0,0.25)]", children: [_jsx("div", { className: "sticky top-0 z-10 -mb-[64px] flex h-[64px] items-center justify-end px-md", children: _jsx("button", { onClick: close, "aria-label": "Close", className: "flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors duration-200 hover:bg-black/60", children: _jsx("svg", { width: "18", height: "18", viewBox: "0 0 18 18", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M4 4l10 10M14 4L4 14", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round" }) }) }) }), _jsxs("div", { className: "relative", children: [hero
                        ? _jsx("div", { className: "flex aspect-[4/3] items-center overflow-hidden bg-[var(--panel)]", children: _jsx(CropImage, { src: hero, alt: "", className: "w-full" }) })
                        : item ? _jsx(Pattern, { tab: item.tab, kind: item.kind, title: item.title, className: "aspect-[4/3] w-full" })
                            : _jsx("div", { className: "aspect-[4/3] bg-[var(--panel)]" }), sharedBy.length > 0 && _jsxs(OnImage, { big: true, children: ["Shared by ", sharedBy.map((s) => s.by).join(', '), " in ", sharedBy[0].group] })] }), _jsxs("div", { className: "flex flex-col gap-xl px-lg pt-lg pb-[calc(30px+env(safe-area-inset-bottom))]", children: [error && _jsx("p", { role: "alert", className: "rounded-sm bg-[var(--panel)] p-md text-sm", children: error }), !item && !error && _jsx("p", { className: "text-[var(--fg-2)]", children: "Loading\u2026" }), item && (_jsxs(_Fragment, { children: [_jsxs("header", { className: "flex flex-col gap-sm", children: [_jsx(Status, { item: item }), _jsx("h2", { className: "text-[30px] leading-[1.1] font-light tracking-[-0.5px] tablet:text-[36px]", children: item.title }), byline && _jsx("p", { className: "text-[var(--fg-2)]", children: byline }), item.address && (_jsxs("a", { href: `https://maps.apple.com/?q=${encodeURIComponent(`${item.title}, ${item.address}`)}`, target: "_blank", rel: "noreferrer", className: "flex items-start gap-xs text-[var(--fg-2)] underline-offset-4 hover:underline", children: [_jsxs("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", className: "mt-[3px] shrink-0", children: [_jsx("path", { d: "M8 14.5s4.5-4.2 4.5-7.8a4.5 4.5 0 0 0-9 0c0 3.6 4.5 7.8 4.5 7.8z", stroke: "currentColor", strokeWidth: "1.4" }), _jsx("circle", { cx: "8", cy: "6.7", r: "1.6", fill: "currentColor" })] }), _jsx("span", { children: item.address })] }))] }), item.status === 'dismissed' ? (_jsx("button", { onClick: () => act(() => api.setStatus(item.id, 'to_do')), className: primary, children: "Restore to your Q" })) : (_jsxs("div", { className: "flex gap-sm", children: [!item.saved && _jsx("button", { onClick: () => act(() => api.save(item.id)), className: `${primary} flex-1`, children: "Add to your Q" }), _jsx("button", { onClick: () => act(() => api.setStatus(item.id, item.status === 'done' ? 'to_do' : 'done')), "aria-pressed": item.status === 'done', className: `flex-1 ${item.saved && item.status !== 'done' ? primary : secondary}`, children: item.status === 'done' ? '✓ Done' : 'Mark done' })] })), notes.map((s, i) => (_jsxs("blockquote", { className: "rounded-md bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsxs("p", { children: ["\u201C", s.note, "\u201D"] }), _jsxs("footer", { className: "mt-xs text-sm text-[var(--fg-2)]", children: [s.by, ", in ", s.group] })] }, i))), links.length > 0 && (_jsx(Section, { title: "Links", children: _jsx("ul", { className: "flex flex-wrap gap-sm", children: links.map((l) => (_jsx("li", { children: _jsxs("a", { href: l.href, target: "_blank", rel: "noreferrer", className: pill, children: [l.label, _jsx("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M3.5 8.5l5-5M4.5 3.5h4v4", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) })] }) }, l.label + l.href))) }) })), groups.length > 0 && (_jsxs(Section, { title: "Share with", children: [_jsx("ul", { className: "flex flex-col overflow-hidden rounded-md bg-[var(--panel)] shadow-inset-subtle", children: groups.map((g, i) => {
                                            const on = !!item.shares?.some((s) => s.group_id === g.id && s.mine);
                                            const others = g.members.filter((m) => !m.me);
                                            return (_jsx("li", { className: i > 0 ? 'border-t border-[var(--panel)]' : '', children: _jsxs("button", { role: "checkbox", "aria-checked": on, onClick: () => act(() => on ? api.unshare(item.id, g.id) : api.share(item.id, g.id)), className: "flex min-h-[60px] w-full items-center gap-md px-md py-sm text-left transition-colors duration-200 hover:bg-[var(--panel)]", children: [_jsx(Faces, { names: others.map((m) => m.name) }), _jsxs("span", { className: "flex min-w-0 flex-1 flex-col", children: [_jsx("span", { className: "font-medium", children: g.name }), _jsx("span", { className: "truncate text-sm text-[var(--fg-2)]", children: others.length ? listNames(others.map((m) => m.name.split(' ')[0])) : 'Just you so far' })] }), _jsx("span", { "aria-hidden": "true", className: `flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${on ? 'bg-[var(--label)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: on && _jsx("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) }) })] }) }, g.id));
                                        }) }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: shareLine(groups, item) })] })), sightings.length > 0 && (_jsx(Section, { title: `Seen ${sightings.length} ${sightings.length === 1 ? 'time' : 'times'}`, children: _jsx("ul", { className: "no-scrollbar -mx-lg flex snap-x snap-mandatory gap-sm overflow-x-auto px-lg", children: sightings.map((s) => (_jsxs("li", { className: `flex shrink-0 snap-start flex-col overflow-hidden rounded-md bg-[var(--panel)] shadow-inset-subtle ${sightings.length > 1 ? 'w-[78%] tablet:w-[60%]' : 'w-full'}`, children: [s.image_url && s.image_url.split('?')[0] !== hero?.split('?')[0] && (_jsx("a", { href: s.image_url, target: "_blank", rel: "noreferrer", className: "flex aspect-[16/9] items-center overflow-hidden", "aria-label": "Open screenshot", children: _jsx(CropImage, { src: s.image_url, alt: "", className: "w-full" }) })), _jsxs("div", { className: "flex flex-col gap-xs p-md text-sm", children: [_jsxs("span", { className: "text-[var(--fg-2)]", children: [new Date(s.captured_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), s.ig_handle ? ` · @${s.ig_handle}` : ''] }), s.evidence && _jsx("p", { className: "leading-5", children: s.evidence }), s.ig_post_url && _jsx("a", { href: s.ig_post_url, target: "_blank", rel: "noreferrer", className: "text-[var(--label)] underline underline-offset-4", children: "View on Instagram" })] })] }, s.id))) }) })), _jsx(Section, { title: "Type", children: _jsxs("label", { className: "relative flex h-12 items-center rounded-md bg-[var(--panel)] px-md shadow-inset-subtle", children: [_jsx("span", { className: "sr-only", children: "Type" }), _jsx("select", { value: item.kind, onChange: (e) => act(() => api.setKind(item.id, e.target.value)), className: "h-full w-full appearance-none bg-transparent pr-xl outline-none", children: KINDS.map((k) => _jsxs("option", { value: k.id, children: [k.label, " \u00B7 ", k.tab] }, k.id)) }), _jsx("svg", { width: "14", height: "14", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", className: "pointer-events-none absolute right-md text-[var(--fg-2)]", children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" }) })] }) }), _jsx(Section, { title: "Tags", children: _jsxs("div", { className: "flex items-start gap-sm", children: [_jsxs("ul", { className: "flex min-h-10 flex-1 flex-wrap items-center gap-xs", children: [item.tags.length === 0 && !addingTag && _jsx("li", { className: "text-sm text-[var(--fg-2)]", children: "No tags yet" }), item.tags.map((t) => (_jsx("li", { children: _jsxs("button", { onClick: () => act(() => api.setTags(item.id, item.tags.filter((x) => x !== t))), "aria-label": `Remove tag ${t}`, className: "flex h-8 items-center gap-xs rounded-full bg-[var(--panel)] pr-sm pl-md text-sm", children: [t, _jsx("span", { "aria-hidden": "true", className: "text-[var(--fg-2)]", children: "\u00D7" })] }) }, t))), addingTag && (_jsx("li", { children: _jsx("form", { onSubmit: (e) => { e.preventDefault(); if (tagDraft.trim())
                                                            act(() => api.setTags(item.id, [...item.tags, tagDraft])).then(() => { setTagDraft(''); setAddingTag(false); }); }, children: _jsx("input", { autoFocus: true, value: tagDraft, onChange: (e) => setTagDraft(e.target.value), onBlur: () => { if (!tagDraft.trim())
                                                                setAddingTag(false); }, placeholder: "New tag", "aria-label": "New tag", enterKeyHint: "done", className: "h-8 w-[140px] rounded-full bg-transparent px-md text-sm ring-1 ring-[var(--label)] outline-none placeholder:text-[var(--fg-2)]" }) }) }))] }), _jsx("button", { onClick: () => setAddingTag(true), "aria-label": "Add a tag", className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ring-[var(--fg-2)] transition-colors duration-200 hover:bg-[var(--panel)]", children: _jsx("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M8 3v10M3 8h10", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round" }) }) })] }) }), _jsxs("div", { className: "flex flex-col items-center gap-md pt-sm", children: [item.tab === 'design' && (_jsx("button", { disabled: true, title: "Coming in the next release", className: `${secondary} w-full opacity-60`, children: item.in_library ? 'In Design Library' : 'Send to Design Library' })), item.status !== 'dismissed' && (_jsx("button", { onClick: () => act(async () => { await (item.added_by_me ? api.remove(item.id) : api.setStatus(item.id, 'dismissed')); close(); }), className: "h-10 px-md text-sm text-[var(--fg-2)] underline underline-offset-4", children: item.added_by_me ? 'Delete from your Q' : 'Skip this' }))] })] }))] })] }));
}
const primary = 'h-12 rounded-full bg-[var(--fg)] px-lg font-medium text-[var(--ground)] transition-opacity duration-200 hover:opacity-90';
const secondary = 'h-12 rounded-full px-lg font-medium ring-1 ring-[var(--fg-2)] transition-colors duration-200 hover:bg-[var(--panel)]';
const pill = 'flex h-10 items-center gap-xs rounded-full px-lg text-sm ring-1 ring-[var(--label)] transition-colors duration-200 hover:bg-[var(--panel)]';
// "Shared with Family and Climbing crew" / "Only in your Q".
function shareLine(groups, item) {
    const names = groups.filter((g) => item.shares?.some((s) => s.group_id === g.id && s.mine)).map((g) => g.name);
    if (names.length === 0)
        return 'Only in your Q. Tap a group to share it.';
    return `Shared with ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`}`;
}
function Section({ title, children }) {
    return (_jsxs("section", { "aria-label": title, className: "flex flex-col gap-sm", children: [_jsx("h3", { className: "text-xs tracking-[0.1em] uppercase text-[var(--label)]", children: title }), children] }));
}
// Up to three overlapping initials, then +N.
function Faces({ names }) {
    const shown = names.slice(0, 3);
    return (_jsxs("span", { "aria-hidden": "true", className: "flex shrink-0 items-center", children: [shown.length === 0 && _jsx("span", { className: "flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg-2)] text-sm font-medium text-[var(--ground)]", children: "+" }), shown.map((n, i) => (_jsx("span", { className: `flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg)] text-sm font-medium text-[var(--ground)] ring-2 ring-[var(--ground)] ${i > 0 ? '-ml-sm' : ''}`, children: (n.trim()[0] ?? '?').toUpperCase() }, i))), names.length > 3 && _jsxs("span", { className: "-ml-sm flex h-9 w-9 items-center justify-center rounded-full bg-[var(--fg-2)] text-xs font-medium text-[var(--ground)] ring-2 ring-[var(--ground)]", children: ["+", names.length - 3] })] }));
}
function listNames(xs) {
    // "Teo, Dea and you" / "Sam, Priya and 4 more" (you included).
    return xs.length <= 2 ? `${xs.join(', ')} and you` : `${xs.slice(0, 2).join(', ')} and ${xs.length - 1} more`;
}
function linkLabel(k) {
    if (k === 'open')
        return 'Website';
    return k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ');
}
