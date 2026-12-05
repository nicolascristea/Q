#!/usr/bin/env node
// Imports a public iCloud shared album into the Design Library (Mac mini).
//   1. reads the album through iCloud's shared-album web API (webstream, then webasseturls),
//   2. downloads the largest copy of each photo (iCloud caps these at about 2048 px),
//   3. holds back exact copies and near-copies (a 64-bit difference hash) and videos, and lists them for Nick,
//   4. sends the rest 20 at a time to q-api POST /library/add with a fixed category (default art),
//   5. after each 20, runs the library step (run-library.sh) so Claude describes, tags and files them
//      the same way as the posters, and the queue never holds more than one chunk.
// Re-runnable: what it already sent is remembered in ~/catch/library/albums/<album>.json.
// Needs Q_LIBRARY_TOKEN in ~/.catch/env, like library.mjs.
//
// Usage: node import-album.mjs <album link or token> [--limit N] [--category art] [--no-file] [--dry-run]
//   --limit N    send at most N new photos this run (default: all)
//   --no-file    only queue them; leave filing to the half-hourly library step
//   --dry-run    read the album, download and check for copies, send nothing
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const API = process.env.Q_API ?? 'https://kapgnbypoxkmzjwmwtzn.supabase.co/functions/v1/q-api';
const env = readEnv(join(homedir(), '.catch', 'env'));
const TOKEN = (process.env.Q_LIBRARY_TOKEN ?? env.Q_LIBRARY_TOKEN ?? '').trim();
const NEAR = 4; // difference-hash bits apart that still count as the same picture
// A nearly flat picture (a white canvas, a black square) hashes to almost all 0s or 1s, so it can't be told apart this way.
const FLAT = (h) => { const ones = BigInt('0x' + h).toString(2).split('1').length - 1; return ones < 10 || ones > 54; };

const args = process.argv.slice(2), opts = {}, rest = [];
for (let i = 0; i < args.length; i++) {
  if (['--limit', '--category'].includes(args[i])) opts[args[i]] = args[++i];
  else if (args[i].startsWith('--')) opts[args[i]] = true;
  else rest.push(args[i]);
}
const flag = (name) => opts[name] === true;
const opt = (name, dflt) => opts[name] ?? dflt;
const album = (rest[0] ?? '').replace(/^.*#/, '').trim();
const LIMIT = Number(opt('--limit', 0)) || Infinity;
const CATEGORY = opt('--category', 'art');
const DRY = flag('--dry-run'), NO_FILE = flag('--no-file');

function readEnv(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// --- iCloud shared album web API. The first call may answer 330 with the album's own host.
let host = 'p01-sharedstreams.icloud.com';
async function icloud(endpoint, body) {
  for (let tries = 0; tries < 4; tries++) {
    const res = await fetch(`https://${host}/${album}/sharedstreams/${endpoint}`, {
      method: 'POST', headers: { 'content-type': 'text/plain', origin: 'https://www.icloud.com' }, body: JSON.stringify(body), redirect: 'manual' });
    const text = await res.text();
    let json = {}; try { json = JSON.parse(text); } catch {}
    if (res.status === 330 && json['X-Apple-MMe-Host']) { host = json['X-Apple-MMe-Host']; continue; }
    if (res.ok) return json;
    if (res.status >= 500 || res.status === 429) { await new Promise((r) => setTimeout(r, 2000 * (tries + 1))); continue; }
    throw new Error(`iCloud ${endpoint}: ${res.status} ${text.slice(0, 200)}`);
  }
  throw new Error(`iCloud ${endpoint}: gave up`);
}

async function api(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { authorization: `Bearer ${TOKEN}`, ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path}: ${res.status} ${body.error ?? ''}`);
  return body;
}

// --- Difference hash: 9x8 greyscale, each pixel brighter than its right neighbour = 1.
const sips = (...a) => execFileSync('sips', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function dhash(file, tmp) {
  sips('-s', 'format', 'bmp', '-z', '8', '9', file, '--out', tmp);
  const b = readFileSync(tmp);
  const offset = b.readUInt32LE(10), w = b.readInt32LE(18), hRaw = b.readInt32LE(22), bpp = b.readUInt16LE(28) / 8;
  const h = Math.abs(hRaw), stride = Math.ceil((w * bpp) / 4) * 4;
  const grey = (x, y) => { const i = offset + (hRaw > 0 ? h - 1 - y : y) * stride + x * bpp; return b[i] * 0.114 + b[i + 1] * 0.587 + b[i + 2] * 0.299; };
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += grey(x, y) > grey(x + 1, y) ? '1' : '0';
  return BigInt('0b' + bits).toString(16).padStart(16, '0');
}
const hamming = (a, b) => { let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!album) { console.error('Give the shared album link or token.'); process.exit(2); }
  if (!DRY && !TOKEN.startsWith('q_')) { console.error('Q_LIBRARY_TOKEN is missing from ~/.catch/env'); process.exit(2); }
  const root = join(homedir(), 'catch', 'library', 'albums');
  const cache = join(root, album.slice(0, 12));
  mkdirSync(cache, { recursive: true });
  const statePath = join(root, `${album.slice(0, 12)}.json`);
  const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { photos: {} };
  const save = () => writeFileSync(statePath, JSON.stringify(state, null, 1));

  const stream = await icloud('webstream', { streamCtag: null });
  const photos = (stream.photos ?? []).slice().sort((a, b) => String(a.dateCreated).localeCompare(String(b.dateCreated)));
  state.name = stream.streamName; state.count = photos.length; save();
  log(`album "${stream.streamName}": ${photos.length} items`);

  // Largest still image of each item.
  const pick = (p) => Object.values(p.derivatives ?? {}).filter((d) => d.checksum && !/video/i.test(d.kind ?? ''))
    .sort((a, b) => Number(b.fileSize ?? 0) - Number(a.fileSize ?? 0))[0];
  const todo = [];
  photos.forEach((p, i) => {
    const s = state.photos[p.photoGuid] ??= { n: i + 1, date: p.dateCreated, caption: p.caption ?? '' };
    s.n = i + 1;
    if (p.mediaAssetType === 'video') { s.status ??= 'held-video'; return; }
    if (!s.status || s.status === 'error') todo.push(p);
  });
  save();
  log(`${todo.length} not yet sent`);

  // Only photos already sent count as seen: a dry run leaves hashes on photos it didn't send.
  // Download in groups of 25 (webasseturls takes a list of guids and answers with signed links per checksum).
  const seenHashes = Object.entries(state.photos).filter(([, s]) => s.hash && s.status === 'queued').map(([g, s]) => [g, s.hash]);
  const seenChecksums = new Map(Object.entries(state.photos).filter(([, s]) => s.checksum && s.status === 'queued').map(([g, s]) => [s.checksum, g]));
  let sent = 0, chunk = [];
  const flush = async () => {
    if (!chunk.length) return;
    const form = new FormData();
    form.set('category', CATEGORY);
    for (const { guid, file } of chunk) form.append('file', new Blob([readFileSync(file)], { type: 'image/jpeg' }), `${guid}.jpg`);
    const r = await api('/library/add', { method: 'POST', body: form });
    for (const res of r.results ?? []) {
      const guid = String(res.name ?? '').replace(/\.jpg$/, '');
      if (state.photos[guid]) state.photos[guid].status = res.status === 'queued' ? 'queued' : res.status === 'already' ? 'held-already-in-library' : 'error';
      if (res.error && state.photos[guid]) state.photos[guid].error = res.error;
    }
    save();
    log(`sent ${chunk.length}: ${r.queued} queued`);
    chunk = [];
    if (!NO_FILE) {
      const f = spawnSync('bash', [join(HERE, 'run-library.sh'), '20'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      log(`library step: ${(f.stdout ?? '').trim().split('\n').slice(-3).join(' | ')}`);
    }
  };

  for (let i = 0; i < todo.length && sent < LIMIT; i += 25) {
    const group = todo.slice(i, i + 25);
    const urls = (await icloud('webasseturls', { photoGuids: group.map((p) => p.photoGuid) })).items ?? {};
    for (const p of group) {
      if (sent >= LIMIT) break;
      const s = state.photos[p.photoGuid], d = pick(p);
      if (!d || !urls[d.checksum]) { s.status = 'error'; s.error = 'no download link'; continue; }
      const file = join(cache, `${p.photoGuid}.jpg`), raw = join(cache, `${p.photoGuid}.raw`);
      if (!existsSync(file)) {
        const u = urls[d.checksum];
        const res = await fetch(`https://${u.url_location}${u.url_path}`);
        if (!res.ok) { s.status = 'error'; s.error = `download ${res.status}`; continue; }
        writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
        // Whatever iCloud serves (JPEG or HEIC), the library gets a JPEG.
        sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '92', raw, '--out', file);
      }
      Object.assign(s, { checksum: d.checksum, width: Number(d.width), height: Number(d.height) });
      if (seenChecksums.has(d.checksum)) { s.status = 'held-copy'; s.same_as = seenChecksums.get(d.checksum); continue; }
      s.hash = dhash(file, join(cache, 'h.bmp'));
      const near = FLAT(s.hash) ? null : seenHashes.find(([, h]) => !FLAT(h) && hamming(h, s.hash) <= NEAR);
      if (near) { s.status = 'held-near-copy'; s.same_as = near[0]; continue; }
      seenHashes.push([p.photoGuid, s.hash]); seenChecksums.set(d.checksum, p.photoGuid);
      if (DRY) { s.status = undefined; continue; }
      chunk.push({ guid: p.photoGuid, file }); sent++;
      if (chunk.length === 20) await flush();
    }
    save();
  }
  if (!DRY) await flush();
  save();

  // same_as holds the other photo's guid: positions shift as the album grows.
  // Report: what was held back, for Nick to look at.
  const held = Object.entries(state.photos).filter(([, s]) => s.status?.startsWith('held') || s.status === 'error')
    .sort(([, a], [, b]) => a.n - b.n);
  const tsv = ['n\tstatus\tsame_as\tguid\tdate\terror', ...held.map(([g, s]) => [s.n, s.status, state.photos[s.same_as]?.n ?? s.same_as ?? '', g, s.date ?? '', s.error ?? ''].join('\t'))];
  writeFileSync(join(root, `${album.slice(0, 12)}-held.tsv`), tsv.join('\n') + '\n');
  const counts = {};
  for (const s of Object.values(state.photos)) counts[s.status ?? (DRY ? 'checked' : 'not sent')] = (counts[s.status ?? (DRY ? 'checked' : 'not sent')] ?? 0) + 1;
  log('done', JSON.stringify(counts));
}
