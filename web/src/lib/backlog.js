import { useSyncExternalStore } from 'react';
import { inputs } from './api';
// Sending a backlog: up to 500 old screenshots, picked once (onboarding, or "Your backlog" in Add).
// Each one is shrunk in the browser and parked in IndexedDB, then sent 10 to a request, 3 requests at a time.
// Parking them first means a reload or a closed tab picks up where it stopped: on an iPhone, picked photos are gone after a reload.
// Once sent, the Mac mini reads them in the background and BacklogToast follows along through GET /captures/backlog.
export const BACKLOG_MAX = 500; // keep in sync with BACKLOG_LIMIT in q-api inputs.ts
const LONG_EDGE = 2000;
const QUALITY = 0.85;
const PER_REQUEST = 10;
const IN_FLIGHT = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const RUN_KEY = 'q-backlog-run';
let state = loadRun();
const listeners = new Set();
function set(next) {
    state = { ...state, ...next };
    try {
        localStorage.setItem(RUN_KEY, JSON.stringify(state));
    }
    catch { /* private mode */ }
    listeners.forEach((l) => l());
}
function loadRun() {
    try {
        const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null');
        // A run that was interrupted mid-send resumes as paused until resume() runs.
        if (r && typeof r.total === 'number')
            return { ...r, phase: r.phase === 'done' || r.phase === 'idle' ? r.phase : 'paused' };
    }
    catch { /* ignore */ }
    return { phase: 'idle', total: 0, sent: 0, skipped: 0 };
}
export function useBacklogSend() {
    return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}
export function clearBacklogRun() { set({ phase: 'idle', total: 0, sent: 0, skipped: 0, stopped: undefined }); }
// --- IndexedDB: the shrunk screenshots waiting to be sent ---
function db() {
    return new Promise((resolve, reject) => {
        const r = indexedDB.open('q-backlog', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('pending', { autoIncrement: true });
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
    });
}
async function tx(mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
        const req = fn(d.transaction('pending', mode).objectStore('pending'));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}
const park = (b) => tx('readwrite', (s) => s.add(b));
const unpark = (key) => tx('readwrite', (s) => s.delete(key));
const parkedKeys = () => tx('readonly', (s) => s.getAllKeys());
const parked = (key) => tx('readonly', (s) => s.get(key));
// Shrinks a screenshot to a 2000 px long edge as JPEG. Anything the browser can't draw is sent as it is.
export async function shrink(file) {
    if (!file.type.startsWith('image/') && !/\.(heic|heif|png|jpe?g|webp)$/i.test(file.name))
        return null;
    try {
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, LONG_EDGE / Math.max(bmp.width, bmp.height));
        const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
        bmp.close();
        const out = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', QUALITY));
        if (out && out.size < file.size)
            return out;
    }
    catch { /* fall through and send the original */ }
    return file.size <= MAX_BYTES ? file : null;
}
let running = false;
let wake = null;
// Starts a new run with freshly picked screenshots.
export async function startBacklog(files) {
    if (running)
        return;
    set({ phase: 'preparing', total: files.length, sent: 0, skipped: 0, stopped: undefined });
    // Shrink and park one at a time (500 decoded screenshots at once would run a phone out of memory),
    // and start sending as soon as the first ones are parked.
    let skipped = 0;
    const parking = (async () => {
        for (const f of files) {
            const b = await shrink(f);
            if (b)
                await park(b);
            else
                set({ skipped: ++skipped });
        }
    })();
    await send(parking);
}
// Carries on with whatever is still parked (after a reload, going offline, or Pause).
export async function resumeBacklog() {
    if (running || state.phase === 'idle' || state.phase === 'done')
        return;
    await send(Promise.resolve());
}
let paused = false;
async function send(parking) {
    running = true;
    paused = false;
    set({ phase: 'sending', stopped: undefined });
    try {
        wake = await navigator.wakeLock?.request('screen') ?? null;
    }
    catch {
        wake = null;
    }
    let parkingDone = false;
    parking.then(() => { parkingDone = true; });
    const taken = new Set();
    async function worker() {
        for (;;) {
            if (paused || state.stopped)
                return;
            const keys = (await parkedKeys()).filter((k) => !taken.has(k)).slice(0, PER_REQUEST);
            if (keys.length === 0) {
                if (parkingDone)
                    return;
                await new Promise((r) => setTimeout(r, 300));
                continue;
            }
            keys.forEach((k) => taken.add(k));
            const form = new FormData();
            form.set('backlog', '1');
            for (const k of keys) {
                const b = await parked(k);
                if (b)
                    form.append('file', b, `backlog-${String(k)}.jpg`);
            }
            try {
                const r = await inputs.add(form);
                let ok = 0, bad = 0;
                for (const x of r.results) {
                    if (x.status === 'queued' || x.status === 'already_caught')
                        ok++;
                    else if (x.status === 'over_cap')
                        set({ stopped: x.error ?? 'You have sent all your backlog screenshots.' });
                    else
                        bad++;
                }
                // The server drops anything that isn't a picture before it gets a result, so count those as skipped too.
                bad += Math.max(0, keys.length - r.results.length);
                if (!state.stopped)
                    for (const k of keys)
                        await unpark(k);
                set({ sent: state.sent + ok, skipped: state.skipped + bad });
            }
            catch {
                keys.forEach((k) => taken.delete(k));
                // Offline, or Q had a hiccup: pause, and carry on when the connection comes back.
                paused = true;
            }
        }
    }
    await Promise.all(Array.from({ length: IN_FLIGHT }, worker));
    await wake?.release().catch(() => { });
    wake = null;
    running = false;
    if (state.stopped) {
        await clearParked();
        set({ phase: 'done' });
        return;
    }
    if (paused) {
        set({ phase: 'paused' });
        return;
    }
    if (parkingDone && (await parkedKeys()).length === 0)
        set({ phase: 'done' });
    else
        set({ phase: 'paused' });
}
async function clearParked() { await tx('readwrite', (s) => s.clear()); }
// Back online: pick up where it stopped.
if (typeof window !== 'undefined')
    window.addEventListener('online', () => { void resumeBacklog(); });
