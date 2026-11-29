import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { account, groups as groupsApi } from '../lib/api';
// Settings section: the groups you're in, who's in them, and who's invited but hasn't signed in yet.
export function Groups() {
    const [list, setList] = useState(null);
    const [msg, setMsg] = useState('');
    const [sharing, setSharing] = useState(undefined);
    useEffect(() => { groupsApi.list().then((r) => setList(r.groups)).catch((e) => setMsg(e.message)); }, []);
    useEffect(() => { account.me().then((m) => setSharing(m.member.share_group_id ?? null)).catch(() => setSharing(null)); }, []);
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
    return (_jsxs("section", { className: "flex max-w-[450px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Groups" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Anything someone shares with a group shows in everyone's pile, marked with who shared it. Open an item and tap Share to add it." }), list && list.length === 0 && _jsx("p", { className: "text-[var(--fg-2)]", children: "You're not in a group yet." }), list && list.length > 0 && sharing !== undefined && (_jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("span", { id: "share-default", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Share my new catches with" }), _jsx("div", { role: "group", "aria-labelledby": "share-default", className: "flex flex-wrap gap-sm", children: [...list.map((g) => ({ id: g.id, name: g.name })), { id: null, name: 'Nobody' }].map((o) => (_jsx("button", { onClick: () => choose(o.id), "aria-pressed": sharing === o.id, className: `h-9 rounded-sm px-md text-sm ${sharing === o.id ? 'bg-[var(--fg)] text-[var(--ground)]' : 'ring-1 ring-[var(--fg-2)]'}`, children: o.name }, o.id ?? 'none'))) }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: sharing ? 'Anything Q reads from your screenshots is shared automatically. To keep one to yourself, open it and tap Shared to make it private.' : 'Nothing is shared unless you share it yourself.' })] })), list?.map((g) => (_jsxs("div", { className: "flex flex-col gap-sm rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsxs("div", { className: "flex items-baseline justify-between gap-md", children: [_jsx("h3", { className: "text-xl", children: g.name }), _jsxs("span", { className: "text-sm text-[var(--fg-2)]", children: [g.shared, " shared"] })] }), _jsxs("ul", { className: "flex flex-col gap-xs", children: [g.members.map((m, i) => (_jsxs("li", { children: [m.name, m.me ? ' (you)' : '', m.role === 'owner' ? _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: " \u00B7 owner" }) : null] }, i))), g.invited?.map((e) => _jsxs("li", { className: "text-[var(--fg-2)]", children: [e, " \u00B7 invited, not signed in yet"] }, e))] })] }, g.id))), msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }));
}
