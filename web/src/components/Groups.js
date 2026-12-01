import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { account, groups as groupsApi } from '../lib/api';
import { group, row, rule, heading } from './Profile';
const note = 'px-lg pt-xs text-sm leading-relaxed text-[var(--fg-2)]';
const pill = 'h-10 shrink-0 rounded-full px-md text-sm font-medium';
const ghost = `${pill} ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]`;
const solid = `${pill} bg-[var(--fg)] text-[var(--ground)]`;
const input = 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--fg-2)]';
const tick = _jsx("svg", { width: "16", height: "16", viewBox: "0 0 14 14", fill: "none", "aria-hidden": "true", className: "shrink-0 text-[var(--label)]", children: _jsx("path", { d: "M3 7.5l2.5 2.5L11 4.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) });
// Shared Qs: the Qs you keep with other people, who's in them, and (for the owner) inviting and removing people.
// Same grouped rows and checks as Account.
export function Groups() {
    const [list, setList] = useState(null);
    const [msg, setMsg] = useState('');
    const [sharing, setSharing] = useState(undefined);
    const [newName, setNewName] = useState('');
    const [emails, setEmails] = useState({});
    const [confirming, setConfirming] = useState(null);
    const [tell, setTell] = useState(null);
    const load = () => groupsApi.list().then((r) => setList(r.groups)).catch((e) => setMsg(e.message));
    useEffect(() => { load(); }, []);
    useEffect(() => { account.me().then((m) => setSharing(m.member.share_group_id ?? null)).catch(() => setSharing(null)); }, []);
    async function run(fn, done) {
        setMsg('');
        setTell(null);
        try {
            await fn();
            if (done)
                setMsg(done);
            await load();
        }
        catch (e) {
            setMsg(e.message);
        }
        setConfirming(null);
    }
    async function choose(groupId) {
        const before = sharing;
        setSharing(groupId);
        try {
            await account.setSharing(groupId);
        }
        catch (e) {
            setSharing(before);
            setMsg(e.message);
        }
    }
    // Remove and Leave ask for a second tap rather than a browser dialog.
    const twoTap = (key, fn) => () => (confirming === key ? fn() : setConfirming(key));
    return (_jsxs("section", { className: "mx-auto flex w-full max-w-[560px] flex-col gap-xl", children: [_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Shared Qs" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Keep a Q with family or friends. Whatever goes in it shows in everyone's Q, with who added it." })] }), list && list.length > 0 && sharing !== undefined && (_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { id: "share-default", className: heading, children: "Share what I add with" }), _jsx("div", { role: "radiogroup", "aria-labelledby": "share-default", className: group, children: [...list.map((g) => ({ id: g.id, name: g.name })), { id: null, name: 'Just my Q' }].map((o, i) => (_jsxs("button", { role: "radio", "aria-checked": sharing === o.id, onClick: () => choose(o.id), className: `${row} w-full text-left ${i ? rule : ''}`, children: [_jsx("span", { children: o.name }), sharing === o.id && tick] }, o.id ?? 'none'))) }), _jsx("p", { className: note, children: sharing ? 'Everything you add is shared automatically. To keep one thing to yourself, open it and untick the Q.' : 'Nothing is shared unless you share it yourself.' })] })), list === null && !msg && _jsx("p", { className: "text-[var(--fg-2)]", children: "Loading\u2026" }), list && list.length === 0 && _jsx("p", { className: "text-[var(--fg-2)]", children: "You're not in a shared Q yet. Start one below for your family or friends." }), list?.map((g) => {
                const owner = g.role === 'owner';
                return (_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsxs("div", { className: "flex items-baseline justify-between gap-md px-lg", children: [_jsx("h3", { className: "text-xl", children: g.name }), _jsxs("span", { className: "text-sm text-[var(--fg-2)]", children: [g.shared, " ", g.shared === 1 ? 'thing' : 'things'] })] }), _jsxs("ul", { className: group, children: [g.members.map((m, i) => {
                                    const key = `rm:${g.id}:${m.user_id}`;
                                    return (_jsxs("li", { className: `${row} ${i ? rule : ''}`, children: [_jsxs("span", { className: "min-w-0 truncate", children: [m.name, (m.me || m.role === 'owner') && _jsxs("span", { className: "text-[var(--fg-2)]", children: [" \u00B7 ", [m.me && 'you', m.role === 'owner' && 'owner'].filter(Boolean).join(', ')] })] }), owner && m.role !== 'owner' && (_jsx("button", { className: confirming === key ? solid : ghost, onClick: twoTap(key, () => run(() => groupsApi.remove(g.id, m.user_id), `Removed ${m.name} from ${g.name}.`)), children: confirming === key ? 'Remove' : 'Remove…' }))] }, m.user_id));
                                }), g.invited?.map((e) => (_jsxs("li", { className: `${row} ${rule}`, children: [_jsxs("span", { className: "min-w-0 truncate text-[var(--fg-2)]", children: [e, " \u00B7 invited"] }), _jsx("button", { className: ghost, onClick: () => run(() => groupsApi.uninvite(g.id, e)), children: "Cancel" })] }, e))), _jsx("li", { className: rule, children: owner ? (_jsxs("form", { className: `${row} pr-[8px]`, onSubmit: (ev) => {
                                            ev.preventDefault();
                                            const email = (emails[g.id] ?? '').trim();
                                            if (!email)
                                                return;
                                            run(async () => {
                                                const r = await groupsApi.invite(g.id, email);
                                                setEmails({ ...emails, [g.id]: '' });
                                                if (r.status === 'added')
                                                    setMsg(`${email} already has a Q, so they're in ${g.name} now.`);
                                                else {
                                                    setMsg(`Invited ${email}. They can sign in at q.selflux.com with that address.`);
                                                    setTell({ email, group: g.name });
                                                }
                                            });
                                        }, children: [_jsx("input", { id: `invite-${g.id}`, "aria-label": `Invite friends to ${g.name}`, type: "email", inputMode: "email", autoComplete: "off", value: emails[g.id] ?? '', onChange: (ev) => setEmails({ ...emails, [g.id]: ev.target.value }), placeholder: "Invite by email", className: input }), _jsx("button", { className: solid, children: "Invite" })] })) : (_jsx("button", { className: `${row} w-full text-left text-[var(--fg-2)]`, onClick: twoTap(`leave:${g.id}`, () => run(() => groupsApi.leave(g.id), `You left ${g.name}.`)), children: confirming === `leave:${g.id}` ? _jsxs("span", { className: "font-medium text-[var(--fg)]", children: ["Tap again to leave ", g.name] }) : `Leave ${g.name}` })) })] })] }, g.id));
            }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("h3", { className: heading, children: "Start a shared Q" }), _jsxs("form", { className: `${group} ${row} flex-row pr-[8px]`, onSubmit: (ev) => {
                            ev.preventDefault();
                            if (newName.trim())
                                run(async () => { await groupsApi.create(newName.trim()); setNewName(''); }, `Started ${newName.trim()}. Invite friends to it above.`);
                        }, children: [_jsx("input", { id: "new-group", "aria-label": "Name", value: newName, onChange: (ev) => setNewName(ev.target.value), placeholder: "Ski crew Q", className: input }), _jsx("button", { className: solid, children: "Start" })] }), _jsx("p", { className: note, children: "The people you invite get their own Q too. Q doesn't send emails, so tell them yourself." })] }), msg && _jsx("p", { role: "status", className: "px-lg text-sm", children: msg }), tell && (_jsxs("a", { className: `self-start ${ghost} flex items-center`, href: `mailto:${encodeURIComponent(tell.email)}?subject=${encodeURIComponent('Join my Q')}&body=${encodeURIComponent(`I've invited you to share my Q in "${tell.group}". Q is a queue of things to read, watch, listen to and visit. Sign in at https://q.selflux.com/invite/ with this email address (${tell.email}) and you'll get a code. You'll have your own Q, and see what the group adds.`)}`, children: ["Tell ", tell.email, " by email"] }))] }));
}
