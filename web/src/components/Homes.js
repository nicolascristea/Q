import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { account } from '../lib/api';
import { geocode } from '../lib/geocode';
// Profile section: the homes that decide what counts as nearby, a road trip or far away.
export function Homes() {
    const [me, setMe] = useState(null);
    const [label, setLabel] = useState('');
    const [address, setAddress] = useState('');
    const [msg, setMsg] = useState('');
    const load = () => account.me().then(setMe).catch((e) => setMsg(e.message));
    useEffect(() => { load(); }, []);
    async function add(e) {
        e.preventDefault();
        try {
            setMsg('Looking it up…');
            const at = await geocode(address);
            if (!at) {
                setMsg(`Couldn't find "${address}". Try a town and state, e.g. San Rafael, CA, or a zip code.`);
                return;
            }
            const r = await account.addHome(label, address, at);
            setMsg(`Added ${r.home.label}: ${r.matched}`);
            setLabel('');
            setAddress('');
            load();
        }
        catch (err) {
            setMsg(err.message);
        }
    }
    return (_jsxs("section", { className: "flex max-w-[450px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Homes" }), _jsxs("p", { className: "text-[var(--fg-2)]", children: ["Places within ", me?.member.local_miles ?? 100, " miles of a home show in Places. Up to ", me?.member.road_trip_miles ?? 450, " miles is a road trip, and anything farther is far away."] }), _jsxs("ul", { className: "flex flex-col gap-sm", children: [me?.homes.map((h) => (_jsxs("li", { className: "flex items-center justify-between rounded-sm bg-[var(--panel)] px-md py-sm shadow-inset-subtle", children: [_jsx("span", { children: h.label }), _jsx("button", { onClick: () => account.removeHome(h.id).then(load), className: "text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Remove" })] }, h.id))), me && me.homes.length === 0 && _jsx("li", { className: "text-[var(--fg-2)]", children: "No homes yet, so every place shows in Places." })] }), _jsxs("form", { onSubmit: add, className: "flex flex-col gap-sm", children: [_jsx("label", { htmlFor: "home-label", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Name" }), _jsx("input", { id: "home-label", required: true, value: label, onChange: (e) => setLabel(e.target.value), placeholder: "Tahoe", className: "h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" }), _jsx("label", { htmlFor: "home-address", className: "text-sm tracking-[0.08em] uppercase text-[var(--label)]", children: "Town or address" }), _jsx("input", { id: "home-address", required: true, value: address, onChange: (e) => setAddress(e.target.value), placeholder: "Tahoe City, CA", className: "h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]" }), _jsx("button", { className: "h-10 rounded-sm bg-[var(--fg)] font-medium text-[var(--ground)]", children: "Add home" })] }), msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }));
}
