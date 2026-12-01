import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { account, groups as groupsApi } from '../lib/api';
const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
const field = 'h-10 min-w-0 flex-1 rounded-sm bg-[var(--ground)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]';
const quiet = 'text-sm text-[var(--fg-2)] underline underline-offset-4';
// Groups page: your groups, who's in them, and (for the owner) inviting and removing people.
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
    return (_jsxs("section", { className: "flex max-w-[450px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Groups" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Share your Q with a group, and see what they add to theirs. Anything shared shows in everyone's Q, marked with who added it. Open a thing to share it or keep it private. To invite friends to your Q, make a group and add their email: they get their own Q too." }), list && list.length > 0 && sharing !== undefined && (_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("span", { id: "share-default", className: label, children: "Share my Q with" }), _jsx("div", { role: "group", "aria-labelledby": "share-default", className: "flex flex-wrap gap-sm", children: [...list.map((g) => ({ id: g.id, name: g.name })), { id: null, name: 'Nobody' }].map((o) => (_jsx("button", { onClick: () => choose(o.id), "aria-pressed": sharing === o.id, className: `h-9 rounded-sm px-md text-sm ${sharing === o.id ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: o.name }, o.id ?? 'none'))) }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: sharing ? 'Everything you add is shared automatically. To keep one to yourself, open it and tap Shared.' : 'Nothing is shared unless you share it yourself.' })] })), list && list.length === 0 && _jsx("p", { className: "text-[var(--fg-2)]", children: "You're not in a group yet. Make one to share your Q with friends." }), list?.map((g) => {
                const owner = g.role === 'owner';
                return (_jsxs("div", { className: "flex flex-col gap-md rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsxs("div", { className: "flex items-baseline justify-between gap-md", children: [_jsx("h3", { className: "text-xl", children: g.name }), _jsxs("span", { className: "text-sm text-[var(--fg-2)]", children: [g.shared, " shared"] })] }), _jsxs("ul", { className: "flex flex-col gap-xs", children: [g.members.map((m) => (_jsxs("li", { className: "flex items-baseline justify-between gap-md", children: [_jsxs("span", { children: [m.name, m.me ? ' (you)' : '', m.role === 'owner' && _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: " \u00B7 owner" })] }), owner && m.role !== 'owner' && (_jsx("button", { className: quiet, onClick: twoTap(`rm:${g.id}:${m.user_id}`, () => run(() => groupsApi.remove(g.id, m.user_id), `Removed ${m.name} from ${g.name}.`)), children: confirming === `rm:${g.id}:${m.user_id}` ? 'Tap again to remove' : 'Remove' }))] }, m.user_id))), g.invited?.map((e) => (_jsxs("li", { className: "flex items-baseline justify-between gap-md text-[var(--fg-2)]", children: [_jsxs("span", { className: "min-w-0 truncate", children: [e, " \u00B7 invited"] }), _jsx("button", { className: quiet, onClick: () => run(() => groupsApi.uninvite(g.id, e)), children: "Cancel" })] }, e)))] }), owner ? (_jsxs("form", { className: "flex flex-col gap-xs", onSubmit: (ev) => {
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
                            }, children: [_jsx("label", { htmlFor: `invite-${g.id}`, className: label, children: "Invite friends to your Q" }), _jsxs("div", { className: "flex gap-sm", children: [_jsx("input", { id: `invite-${g.id}`, type: "email", inputMode: "email", autoComplete: "off", value: emails[g.id] ?? '', onChange: (ev) => setEmails({ ...emails, [g.id]: ev.target.value }), placeholder: "name@example.com", className: field }), _jsx("button", { className: "h-10 shrink-0 rounded-sm bg-[var(--fg)] px-md font-medium text-[var(--ground)]", children: "Invite" })] })] })) : (_jsx("button", { className: `self-start ${quiet}`, onClick: twoTap(`leave:${g.id}`, () => run(() => groupsApi.leave(g.id), `You left ${g.name}.`)), children: confirming === `leave:${g.id}` ? 'Tap again to leave' : `Leave ${g.name}` }))] }, g.id));
            }), _jsxs("form", { className: "flex flex-col gap-xs", onSubmit: (ev) => {
                    ev.preventDefault();
                    if (newName.trim())
                        run(async () => { await groupsApi.create(newName.trim()); setNewName(''); }, `Made ${newName.trim()}. Invite friends to it above.`);
                }, children: [_jsx("label", { htmlFor: "new-group", className: label, children: "New group" }), _jsxs("div", { className: "flex gap-sm", children: [_jsx("input", { id: "new-group", value: newName, onChange: (ev) => setNewName(ev.target.value), placeholder: "Ski crew", className: field.replace('bg-[var(--ground)]', 'bg-[var(--panel)]') }), _jsx("button", { className: "h-10 shrink-0 rounded-sm px-md ring-1 ring-[var(--fg-2)]", children: "Make group" })] })] }), msg && _jsx("p", { role: "status", className: "text-sm", children: msg }), tell && (_jsxs("a", { className: `self-start ${quiet}`, href: `mailto:${encodeURIComponent(tell.email)}?subject=${encodeURIComponent('Join my Q')}&body=${encodeURIComponent(`I've invited you to share my Q in "${tell.group}". Q is a queue of things to read, watch, listen to and visit. Sign in at https://q.selflux.com/invite/ with this email address (${tell.email}) and you'll get a code. You'll have your own Q, and see what the group adds.`)}`, children: ["Tell ", tell.email, " by email"] }))] }));
}
