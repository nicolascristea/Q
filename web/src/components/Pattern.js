import { jsx as _jsx } from "react/jsx-runtime";
// An abstract picture for things that came in as text or a link, with no image.
// The tab picks the motif (rings for places, bursts for events, bands for film, waves for music, lines for reading,
// arcs for travel, a scatter for the rest) and the title seeds the details, so each thing always gets the same picture.
// Colours come from the tab's own tokens, so it sits on every ground.
function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
function rng(seed) {
    let a = seed;
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const W = 400, H = 300;
const INK = ['var(--label)', 'var(--fg-2)', 'var(--fg)'];
export function Pattern({ tab, kind, title, className = '' }) {
    const r = rng(hash(`${kind}:${title}`));
    const pick = (xs) => xs[Math.floor(r() * xs.length)];
    const accent = pick(INK);
    const els = [];
    const stroke = { fill: 'none', stroke: accent, strokeWidth: 2 + r() * 3, strokeLinecap: 'round' };
    if (tab === 'places') {
        const cx = W * (0.2 + r() * 0.6), cy = H * (0.2 + r() * 0.6), n = 7 + Math.floor(r() * 6);
        for (let i = 1; i <= n; i++) {
            const rx = i * (22 + r() * 6), ry = rx * (0.7 + r() * 0.3);
            els.push(_jsx("ellipse", { cx: cx, cy: cy, rx: rx, ry: ry, transform: `rotate(${r() * 40 - 20} ${cx} ${cy})`, ...stroke, opacity: 1 - i / (n + 2) }, i));
        }
    }
    else if (tab === 'events') {
        const cx = W * (0.25 + r() * 0.5), cy = H * (0.3 + r() * 0.4), n = 18 + Math.floor(r() * 18);
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2, r1 = 20 + r() * 30, r2 = 90 + r() * 160;
            els.push(_jsx("line", { x1: cx + Math.cos(a) * r1, y1: cy + Math.sin(a) * r1, x2: cx + Math.cos(a) * r2, y2: cy + Math.sin(a) * r2, ...stroke, opacity: 0.4 + r() * 0.6 }, i));
        }
        els.push(_jsx("circle", { cx: cx, cy: cy, r: 10 + r() * 10, fill: accent }, "c"));
    }
    else if (tab === 'film') {
        let y = 0;
        while (y < H) {
            const h = 8 + r() * 46;
            els.push(_jsx("rect", { x: 0, y: y, width: W, height: h * 0.7, fill: pick(INK), opacity: 0.15 + r() * 0.6 }, y));
            y += h;
        }
    }
    else if (tab === 'music') {
        const n = 6 + Math.floor(r() * 6), f = 1 + r() * 3, amp = 10 + r() * 30;
        for (let i = 0; i < n; i++) {
            const y0 = (H / (n + 1)) * (i + 1), ph = r() * Math.PI * 2;
            let d = `M0 ${y0}`;
            for (let x = 0; x <= W; x += 10)
                d += ` L${x} ${y0 + Math.sin((x / W) * Math.PI * 2 * f + ph + i * 0.4) * amp}`;
            els.push(_jsx("path", { d: d, ...stroke, opacity: 0.35 + (i / n) * 0.65 }, i));
        }
    }
    else if (tab === 'books' || tab === 'articles') {
        let y = 30;
        while (y < H - 20) {
            let x = 30;
            while (x < W - 40) {
                const w = 15 + r() * 70;
                if (x + w > W - 30)
                    break;
                els.push(_jsx("rect", { x: x, y: y, width: w, height: 8, rx: 4, fill: accent, opacity: 0.3 + r() * 0.6 }, `${x}-${y}`));
                x += w + 8;
            }
            y += 22 + (r() < 0.15 ? 18 : 0);
        }
    }
    else if (tab === 'travel') {
        const n = 5 + Math.floor(r() * 5);
        for (let i = 0; i < n; i++) {
            const x1 = r() * W * 0.4, x2 = W * 0.6 + r() * W * 0.4, y1 = H * (0.5 + r() * 0.5), y2 = H * (0.5 + r() * 0.5), lift = 80 + r() * 200;
            els.push(_jsx("path", { d: `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`, ...stroke, strokeDasharray: r() < 0.5 ? '2 10' : undefined, opacity: 0.4 + r() * 0.6 }, i));
            els.push(_jsx("circle", { cx: x2, cy: y2, r: 5, fill: accent }, `d${i}`));
        }
    }
    else {
        const n = 14 + Math.floor(r() * 16);
        for (let i = 0; i < n; i++) {
            const size = 10 + r() * 70;
            els.push(r() < 0.5
                ? _jsx("circle", { cx: r() * W, cy: r() * H, r: size / 2, fill: pick(INK), opacity: 0.2 + r() * 0.6 }, i)
                : _jsx("rect", { x: r() * W, y: r() * H, width: size, height: size, fill: pick(INK), opacity: 0.2 + r() * 0.6, transform: `rotate(${r() * 90} ${W / 2} ${H / 2})` }, i));
        }
    }
    return (_jsx("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true", className: `block bg-[var(--panel)] ${className}`, children: els }));
}
