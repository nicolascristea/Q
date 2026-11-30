import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { RADII } from '../lib/distance';
const ring = 'flex h-8 items-center gap-xs rounded-sm px-md text-sm ring-1 ring-[var(--fg-2)]';
export function DistanceFilter({ homes, value, onChange, onHere }) {
    const [msg, setMsg] = useState('');
    const originKey = value.origin === 'nearest' ? 'nearest' : value.origin === 'here' ? 'here' : `home:${value.origin.home}`;
    function pick(key) {
        setMsg('');
        if (key === 'here') {
            if (!navigator.geolocation) {
                setMsg('This browser can’t share your location.');
                return;
            }
            navigator.geolocation.getCurrentPosition((p) => { onHere({ lat: p.coords.latitude, lng: p.coords.longitude }); onChange({ ...value, origin: 'here' }); }, () => setMsg('Couldn’t get your location. Allow it in the browser, or add your zip or town as a home in Settings.'), { maximumAge: 5 * 60_000, timeout: 10_000 });
            return;
        }
        const origin = key === 'nearest' ? 'nearest' : { home: key.slice(5) };
        onChange({ ...value, origin });
    }
    return (_jsxs(_Fragment, { children: [_jsxs("label", { className: ring, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "Within" }), _jsxs("select", { "aria-label": "Distance", value: value.radius ?? '', onChange: (e) => onChange({ ...value, radius: e.target.value ? Number(e.target.value) : null }), className: "bg-transparent font-medium outline-none", children: [_jsx("option", { value: "", children: "Any distance" }), RADII.map((r) => _jsxs("option", { value: r, children: [r, " miles"] }, r))] })] }), value.radius != null && (_jsxs("label", { className: ring, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "of" }), _jsxs("select", { "aria-label": "Distance from", value: originKey, onChange: (e) => pick(e.target.value), className: "bg-transparent font-medium outline-none", children: [_jsx("option", { value: "nearest", children: "My nearest home" }), homes.map((h) => _jsx("option", { value: `home:${h.id}`, children: h.label }, h.id)), _jsx("option", { value: "here", children: "My location now" })] })] })), msg && _jsx("p", { role: "status", className: "basis-full text-sm text-[var(--fg-2)]", children: msg })] }));
}
