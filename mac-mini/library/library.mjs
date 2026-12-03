#!/usr/bin/env node
// Design Library step (Mac mini). Files the catches Nick moved to the Design Library:
//   1. asks q-api what is waiting (GET /library/queue),
//   2. cuts the artwork out of the screenshot (no status bar, caption or comments) with sips,
//   3. has Claude look at it and write the description and style tags in the library's own vocabulary,
//   4. makes the thumbnail and sends everything to q-api (POST /library/:id/done), which files it in
//      public.design_library and the DesignReferences bucket.
// Needs Q_LIBRARY_TOKEN (a Q key from nicolascristea@'s Help page) in ~/.catch/env. No other secrets.
// Usage: node library.mjs [how many, default 10]
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const API = process.env.Q_API ?? 'https://kapgnbypoxkmzjwmwtzn.supabase.co/functions/v1/q-api';
const env = readEnv(join(homedir(), '.catch', 'env'));
const TOKEN = (process.env.Q_LIBRARY_TOKEN ?? env.Q_LIBRARY_TOKEN ?? '').trim();
const LIMIT = Number(process.argv[2] ?? 10) || 10;
const THUMB_WIDTH = 400;
// launchd starts with a bare environment, so hand Claude the long-lived sign-in from ~/.catch/env
// (CLAUDE_CODE_OAUTH_TOKEN, set up for the catch runs) instead of relying on the interactive login.
const claudeEnv = { ...process.env, ...(env.CLAUDE_CODE_OAUTH_TOKEN ? { CLAUDE_CODE_OAUTH_TOKEN: env.CLAUDE_CODE_OAUTH_TOKEN.trim() } : {}) };

function readEnv(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

async function api(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { authorization: `Bearer ${TOKEN}`, ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path}: ${res.status} ${body.error ?? ''}`);
  return body;
}

const sips = (...args) => execFileSync('sips', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function sizeOf(file) {
  const out = sips('-g', 'pixelWidth', '-g', 'pixelHeight', file);
  return { w: Number(out.match(/pixelWidth: (\d+)/)[1]), h: Number(out.match(/pixelHeight: (\d+)/)[1]) };
}

// --- Finding the artwork inside a screenshot. Same idea as web/src/lib/crop.ts, but it keeps the whole band
// (not a square), since the library keeps each piece at its own proportions.
function readBmp(file) {
  const b = readFileSync(file);
  const offset = b.readUInt32LE(10), w = b.readInt32LE(18), hRaw = b.readInt32LE(22), bpp = b.readUInt16LE(28);
  const h = Math.abs(hRaw), bytes = bpp / 8, stride = Math.ceil((w * bytes) / 4) * 4;
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const srcRow = hRaw > 0 ? h - 1 - y : y;
    for (let x = 0; x < w; x++) {
      const i = offset + srcRow * stride + x * bytes, o = (y * w + x) * 4;
      px[o] = b[i + 2]; px[o + 1] = b[i + 1]; px[o + 2] = b[i]; px[o + 3] = 255;
    }
  }
  return { px, w, h };
}
const BG_DISTANCE = 48, BG_SHARE = 0.55, EDGE_BAND = 0.02, MIN_BAND = 0.2, INSET = 0.01, GAP = 2;
function longestRun(flags) {
  const f = flags.slice();
  for (let i = 0; i < f.length; i++) {
    if (f[i]) continue;
    let j = i; while (j < f.length && !f[j]) j++;
    if (i > 0 && j < f.length && j - i <= GAP) for (let k = i; k < j; k++) f[k] = true;
    i = j;
  }
  let best = null;
  for (let i = 0; i < f.length; i++) {
    if (!f[i]) continue;
    let j = i; while (j < f.length && f[j]) j++;
    if (!best || j - i > best[1] - best[0]) best = [i, j];
    i = j;
  }
  return best;
}
export function bandFromPixels(d, w, h) {
  const edge = Math.max(1, Math.round(h * EDGE_BAND)), buckets = new Map();
  for (let y = 0; y < h; y++) {
    if (y >= edge && y < h - edge) continue;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const v = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
      v.n++; v.r += d[i]; v.g += d[i + 1]; v.b += d[i + 2]; buckets.set(k, v);
    }
  }
  let best = { n: 0, r: 255, g: 255, b: 255 };
  for (const v of buckets.values()) if (v.n > best.n) best = v;
  const bg = [best.r / Math.max(1, best.n), best.g / Math.max(1, best.n), best.b / Math.max(1, best.n)];
  const near = (i) => Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) < BG_DISTANCE;
  const rowFlags = [];
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (near((y * w + x) * 4)) n++; rowFlags.push(n / w < BG_SHARE); }
  const rows = longestRun(rowFlags);
  if (!rows || (rows[1] - rows[0]) / h < MIN_BAND) return null;
  const colFlags = [];
  for (let x = 0; x < w; x++) { let n = 0; for (let y = rows[0]; y < rows[1]; y++) if (near((y * w + x) * 4)) n++; colFlags.push(n / (rows[1] - rows[0]) < BG_SHARE); }
  let cols = longestRun(colFlags);
  if (!cols || (cols[1] - cols[0]) / w < MIN_BAND) cols = [0, w];
  const box = { x0: cols[0] / w + INSET, y0: rows[0] / h + INSET, x1: cols[1] / w - INSET, y1: rows[1] / h - INSET };
  // Nearly the whole picture: it isn't a screenshot, leave it alone.
  if (box.x1 - box.x0 > 0.95 && box.y1 - box.y0 > 0.95) return null;
  return box;
}
function cropTo(src, box, size, out) {
  const x = Math.round(box.x0 * size.w), y = Math.round(box.y0 * size.h);
  const w = Math.round((box.x1 - box.x0) * size.w), h = Math.round((box.y1 - box.y0) * size.h);
  sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '90', '-c', String(h), String(w), '--cropOffset', String(y), String(x), src, '--out', out);
}

// --- Claude looks at the crop and writes the library entry.
function describe(dir, item, cropFile, fullFile, hint) {
  const prompt = readFileSync(join(HERE, 'library-prompt.md'), 'utf8')
    .replaceAll('__CROP__', cropFile).replaceAll('__FULL__', fullFile)
    .replaceAll('__TITLE__', item.title ?? '').replaceAll('__CREATOR__', item.creator ?? '')
    .replaceAll('__CATEGORY__', item.library.category).replaceAll('__SUBTYPE__', item.subtype ?? '')
    .replaceAll('__HINT__', hint.join(', ') || 'none')
    .replaceAll('__SOURCE__', item.library.via === 'add'
      ? 'Nick added this image straight to the library, so both images are the same picture: it is the artwork, not a screenshot. Set crop_ok true.'
      : 'It came from a screenshot in Q.')
    .replaceAll('__AUTO__', item.library.category === 'auto'
      ? 'The category is "auto": pick one and return it as **category**: graphic (posters, branding, packaging, editorial, type), illustration, art, photo, film (stills), website, motion-graphics or space (architecture, interiors). Use reference only if none fits.'
      : 'Return **category**: null.');
  const r = spawnSync('claude', ['-p', prompt, '--permission-mode', 'dontAsk', '--allowedTools', 'Read'],
    { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 240_000, env: claudeEnv });
  const text = `${r.stdout ?? ''}`;
  const json = text.match(/\{[\s\S]*\}/g)?.pop();
  if (!json) throw new Error(`no answer from Claude: ${(r.stderr || text).slice(0, 300)}`);
  return JSON.parse(json);
}

async function fileOne(item) {
  const dir = mkdtempSync(join(tmpdir(), 'q-library-'));
  try {
    const full = join(dir, 'full'), crop = join(dir, 'crop.jpg'), small = join(dir, 'small.bmp'), thumb = join(dir, 'thumb.jpg');
    const res = await fetch(item.image_url);
    if (!res.ok) throw new Error(`image download ${res.status}`);
    writeFileSync(full, Buffer.from(await res.arrayBuffer()));
    const size = sizeOf(full);
    sips('-s', 'format', 'bmp', '--resampleWidth', '96', full, '--out', small);
    const { px, w, h } = readBmp(small);
    // Pieces added in the Design Library are the artwork already; only screenshots from Q need cutting out.
    const added = item.library.via === 'add';
    const band = added ? null : bandFromPixels(px, w, h);
    cropTo(full, band ?? { x0: 0, y0: 0, x1: 1, y1: 1 }, size, crop);

    const hint = [...(item.library.tags ?? [])];
    let entry = describe(dir, item, crop, full, hint);
    // Claude says the cut missed part of the artwork (or kept app chrome): use its box on the full screenshot instead.
    if (!added && entry.crop_ok === false && Array.isArray(entry.box) && entry.box.length === 4) {
      const [x0, y0, x1, y1] = entry.box.map(Number);
      if ([x0, y0, x1, y1].every((v) => v >= 0 && v <= 1) && x1 - x0 > 0.1 && y1 - y0 > 0.1) cropTo(full, { x0, y0, x1, y1 }, size, crop);
    }
    const cs = sizeOf(crop);
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '--resampleWidth', String(Math.min(THUMB_WIDTH, cs.w)), crop, '--out', thumb);

    const form = new FormData();
    form.set('original', new Blob([readFileSync(crop)], { type: 'image/jpeg' }), 'original.jpg');
    form.set('thumbnail', new Blob([readFileSync(thumb)], { type: 'image/jpeg' }), 'thumb.jpg');
    form.set('description', String(entry.description ?? ''));
    form.set('tags', JSON.stringify(entry.tags ?? []));
    // Added with category 'auto': Claude picked one (POST /done ignores it when the piece already has a category).
    if (item.library.category === 'auto' && entry.category) form.set('category', String(entry.category));
    for (const k of ['primary_color', 'brightness', 'high_contrast', 'has_typography']) if (entry[k] != null) form.set(k, String(entry[k]));
    const done = await api(`/library/${item.id}/done`, { method: 'POST', body: form });
    console.log(`filed ${item.id} "${item.title}" as ${entry.category && item.library.category === 'auto' ? entry.category : item.library.category} -> ${done.design_library_id}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!TOKEN.startsWith('q_')) { console.error('Q_LIBRARY_TOKEN is missing from ~/.catch/env'); process.exit(2); }
  const { items } = await api(`/library/queue?limit=${LIMIT}`);
  console.log(`${new Date().toISOString()} library step: ${items.length} waiting`);
  let failed = 0;
  for (const item of items) {
    try { await fileOne(item); } catch (e) { failed++; console.error(`could not file ${item.id} "${item.title}": ${e.message}`); }
  }
  process.exit(failed ? 1 : 0);
}
