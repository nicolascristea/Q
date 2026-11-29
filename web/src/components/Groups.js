import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { groups as groupsApi } from '../lib/api';
// Settings section: the groups you're in, who's in them, and who's invited but hasn't signed in yet.
export function Groups() {
    const [list, setList] = useState(null);
    const [msg, setMsg] = useState('');
    useEffect(() => { groupsApi.list().then((r) => setList(r.groups)).catch((e) => setMsg(e.message)); }, []);
    return (_jsxs("section", { className: "flex max-w-[450px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Groups" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "Anything someone shares with a group shows in everyone's pile, marked with who shared it. Open an item and tap Share to add it." }), list && list.length === 0 && _jsx("p", { className: "text-[var(--fg-2)]", children: "You're not in a group yet." }), list?.map((g) => (_jsxs("div", { className: "flex flex-col gap-sm rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle", children: [_jsxs("div", { className: "flex items-baseline justify-between gap-md", children: [_jsx("h3", { className: "text-xl", children: g.name }), _jsxs("span", { className: "text-sm text-[var(--fg-2)]", children: [g.shared, " shared"] })] }), _jsxs("ul", { className: "flex flex-col gap-xs", children: [g.members.map((m, i) => (_jsxs("li", { children: [m.name, m.me ? ' (you)' : '', m.role === 'owner' ? _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: " \u00B7 owner" }) : null] }, i))), g.invited?.map((e) => _jsxs("li", { className: "text-[var(--fg-2)]", children: [e, " \u00B7 invited, not signed in yet"] }, e))] })] }, g.id))), msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }));
}
