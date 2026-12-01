import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { RADII } from '../lib/distance';
const ring = 'relative flex h-11 items-center gap-xs pl-lg pr-[34px] text-sm font-medium';
const chev = _jsx("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", className: "pointer-events-none absolute right-md", children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) });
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
            navigator.geolocation.getCurrentPosition((p) => { onHere({ lat: p.coords.latitude, lng: p.coords.longitude }); onChange({ ...value, origin: 'here' }); }, () => setMsg('Couldn’t get your location. Allow it in the browser, or add your zip or town as a home in your Profile.'), { maximumAge: 5 * 60_000, timeout: 10_000 });
            return;
        }
        const origin = key === 'nearest' ? 'nearest' : { home: key.slice(5) };
        onChange({ ...value, origin });
    }
    return (_jsxs(_Fragment, { children: [_jsxs("label", { className: ring, children: [_jsxs("select", { "aria-label": "Distance", value: value.radius ?? '', onChange: (e) => onChange({ ...value, radius: e.target.value ? Number(e.target.value) : null }), className: "appearance-none bg-transparent font-medium outline-none", children: [_jsx("option", { value: "", children: "Any distance" }), RADII.map((r) => _jsxs("option", { value: r, children: [r, " miles"] }, r))] }), chev] }), value.radius != null && (_jsxs("label", { className: ring, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "of" }), _jsxs("select", { "aria-label": "Distance from", value: originKey, onChange: (e) => pick(e.target.value), className: "bg-transparent font-medium outline-none", children: [_jsx("option", { value: "nearest", children: "My nearest home" }), homes.map((h) => _jsx("option", { value: `home:${h.id}`, children: h.label }, h.id)), _jsx("option", { value: "here", children: "My location now" })] })] })), msg && _jsx("p", { role: "status", className: "basis-full text-sm text-[var(--fg-2)]", children: msg })] }));
}
