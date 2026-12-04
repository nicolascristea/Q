#!/usr/bin/env node
// Adds a folder of images to the Design Library (Mac mini), the same way as import-album.mjs:
// sends them 10 at a time (20 at once can go over the edge function's memory limit) to q-api POST /library/add, then runs the library step (run-library.sh) so Claude
// describes, tags and files each chunk. q-api already skips pictures that are byte-for-byte in the library.
// Re-runnable: what it sent is remembered in ~/catch/library/folders/<folder name>.json.
//
// Usage: node import-folder.mjs <folder> [--category art|photo|poster|website|motion-graphics|reference|auto] [--limit N] [--no-file]
//   --category  default auto: Claude picks one per image. Subfolders are included.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, dirname, basename, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const API = process.env.Q_API ?? 'https://kapgnbypoxkmzjwmwtzn.supabase.co/functions/v1/q-api';
const env = readEnv(join(homedir(), '.catch', 'env'));
const TOKEN = (process.env.Q_LIBRARY_TOKEN ?? env.Q_LIBRARY_TOKEN ?? '').trim();
const IMAGES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.tif', '.tiff', '.gif']);
const MAX = 14 * 1024 * 1024;

const args = process.argv.slice(2), opts = {}, rest = [];
for (let i = 0; i < args.length; i++) {
  if (['--limit', '--category'].includes(args[i])) opts[args[i]] = args[++i];
  else if (args[i].startsWith('--')) opts[args[i]] = true;
  else rest.push(args[i]);
}
const FOLDER = rest[0];
const CATEGORY = opts['--category'] ?? 'auto';
const LIMIT = Number(opts['--limit']) || Infinity;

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
const sips = (...a) => execFileSync('sips', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const walk = (dir) => readdirSync(dir).filter((n) => !n.startsWith('.')).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : IMAGES.has(extname(n).toLowerCase()) ? [p] : [];
}).sort();

async function api(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { authorization: `Bearer ${TOKEN}`, ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path}: ${res.status} ${body.error ?? ''}`);
  return body;
}

// JPEG, PNG and WebP go as they are; anything else (HEIC, TIFF, GIF) or anything too big becomes a JPEG
// at most 2048 px on the long side, like the shared-album copies.
let converted = 0;
function prepare(file, tmp) {
  const ext = extname(file).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext) && statSync(file).size <= MAX) return file;
  const out = join(tmp, `${++converted}.jpg`);
  sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '90', '-Z', '2048', file, '--out', out);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!FOLDER || !existsSync(FOLDER)) { console.error('Give a folder of images.'); process.exit(2); }
  if (!TOKEN.startsWith('q_')) { console.error('Q_LIBRARY_TOKEN is missing from ~/.catch/env'); process.exit(2); }
  const root = join(homedir(), 'catch', 'library', 'folders');
  mkdirSync(root, { recursive: true });
  const statePath = join(root, `${basename(FOLDER).replace(/[^\w.-]+/g, '_')}.json`);
  const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { files: {} };
  const save = () => writeFileSync(statePath, JSON.stringify(state, null, 1));
  const tmp = join(tmpdir(), 'q-import-folder'); mkdirSync(tmp, { recursive: true });

  const files = walk(FOLDER).filter((f) => !['queued', 'already'].includes(state.files[relative(FOLDER, f)]?.status));
  log(`${FOLDER}: ${files.length} to send, category ${CATEGORY}`);
  let sent = 0, chunk = [];
  const flush = async () => {
    if (!chunk.length) return;
    const form = new FormData();
    form.set('category', CATEGORY);
    chunk.forEach(({ path }, i) => form.append('file', new Blob([readFileSync(path)]), `${i}${extname(path).toLowerCase()}`));
    const r = await api('/library/add', { method: 'POST', body: form });
    (r.results ?? []).forEach((res) => {
      const i = parseInt(String(res.name ?? ''), 10), key = chunk[i]?.key;
      if (key) state.files[key] = { status: res.status, ...(res.error ? { error: res.error } : {}) };
    });
    save();
    log(`sent ${chunk.length}: ${r.queued} queued`);
    chunk = [];
    if (!opts['--no-file']) {
      const f = spawnSync('bash', [join(HERE, 'run-library.sh'), '20'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      log(`library step: ${(f.stdout ?? '').trim().split('\n').slice(-3).join(' | ')}`);
    }
  };
  for (const f of files) {
    if (sent >= LIMIT) break;
    const key = relative(FOLDER, f);
    try { chunk.push({ key, path: prepare(f, tmp) }); sent++; }
    catch (e) { state.files[key] = { status: 'rejected', error: `could not convert: ${e.message.slice(0, 80)}` }; continue; }
    if (chunk.length === 10) await flush();
  }
  await flush();
  save();
  const counts = {};
  for (const s of Object.values(state.files)) counts[s.status] = (counts[s.status] ?? 0) + 1;
  log('done', JSON.stringify(counts));
}
