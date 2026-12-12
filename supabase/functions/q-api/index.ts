// Q API: the only way into the `catch` schema.
// Callers: the web app (Supabase Auth session JWT) and agents/MCP (personal token "q_…").
// It talks to Postgres directly (SUPABASE_DB_URL), so `catch` never needs exposing to PostgREST.
//
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL (all provided by Supabase),
//          Q_OWNER_EMAIL (optional: the default owner, who claims every unowned capture on first sign-in;
//          without it, the owner's catch.members row is inserted by hand with is_default_owner = true),
//          Q_ALLOWED_ORIGINS (comma-separated, e.g. "https://q.selflux.com,http://localhost:5173"),
//          Q_INBOUND_SECRET (the password in the Postmark inbound webhook URL: https://postmark:<secret>@…/q-api/inbound/postmark).

import postgres from 'npm:postgres@3.4.5';
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { clusterTrips, DEFAULT_RANGES, type Home, placeEntity, type Ranges, TABS } from './tabs.ts';
import { adminIds, INVITE_DAYS, inviteEmail, inviteLink, newKey, normalizeKey, sendInvite, showKey } from './invites.ts';
import { cleanTags, guessCategory, imageSize, isCategory, LIBRARY_CATEGORIES, LIBRARY_FOLDERS, libraryObjectPath, orientation, pageImage, titleFromFile } from './library.ts';
import { BACKLOG_LIMIT, backlogLeft, IMAGE_TYPES, imageType, ingest, remainingToday, senderEmail, senderLooksForged, uploadsFromEmail, uploadsFromForm } from './inputs.ts';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 3 });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const OWNER_EMAIL = (Deno.env.get('Q_OWNER_EMAIL') ?? '').toLowerCase();
const ORIGINS = [...(Deno.env.get('Q_ALLOWED_ORIGINS') ?? 'https://q.selflux.com,http://localhost:5173').split(',').map((s) => s.trim()),
  // The Design Library (o.selflux.com; selflux.com/design-library and llllo.selflux.com redirect there) adds pieces
  // through /library/add. The old origins stay until the redirects have been live a while.
  'https://o.selflux.com', 'https://llllo.selflux.com', 'https://selflux.com', 'https://www.selflux.com'];
// Vercel preview deployments. CORS is not the security boundary here (every call needs a bearer token).
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.vercel\.app$/;
// Invite keys work with any email (friends often sign in with another address). false: only the invited one.
const KEY_ANY_EMAIL = true;
const STATUSES = ['to_do', 'done', 'dismissed'];
// Keep in sync with catch.entities_kind_check and web/src/lib/kinds.ts.
const KINDS = ['film', 'tv', 'game', 'track', 'album', 'artist', 'podcast', 'book', 'place', 'deal', 'website', 'app', 'tool', 'video', 'article', 'recipe', 'tip', 'design', 'product', 'event', 'style', 'other'];

type Caller = { userId: string; email: string | null; canWrite: boolean };

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'access-control-allow-origin': ORIGINS.includes(origin) || PREVIEW_ORIGIN.test(origin) ? origin : ORIGINS[0],
    'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info, x-q-invite-key',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    vary: 'origin',
  };
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Works out who is calling, and makes sure they are a member (or may become one).
async function authenticate(req: Request): Promise<Caller> {
  const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!bearer) throw new HttpError(401, 'sign in required');

  if (bearer.startsWith('q_')) {
    const [row] = await sql`
      update catch.api_tokens set last_used_at = now()
      where token_hash = ${await sha256Hex(bearer)} and revoked_at is null
      returning user_id, scope`;
    if (!row) throw new HttpError(401, 'invalid token');
    return { userId: row.user_id, email: null, canWrite: row.scope === 'read_write' };
  }

  const { data, error } = await admin.auth.getUser(bearer);
  if (error || !data.user) throw new HttpError(401, 'invalid session');
  const user = data.user;
  const email = (user.email ?? '').toLowerCase();

  const [member] = await sql`select user_id from catch.members where user_id = ${user.id}`;
  if (!member) {
    // First sign-in: the owner, someone with a pending group invite, or someone with an unused invite key.
    // Everyone else is turned away. The web app sends the key it was given in x-q-invite-key.
    const invites = await sql`select id, group_id from catch.group_invites where lower(email) = ${email} and accepted_at is null`;
    const isOwner = OWNER_EMAIL !== '' && email === OWNER_EMAIL;
    const key = normalizeKey(req.headers.get('x-q-invite-key') ?? '');
    const [access] = key ? await sql`
      select id, group_id from catch.access_invites
      where key = ${key} and used_at is null and revoked_at is null and expires_at > now()
        and (${KEY_ANY_EMAIL} or lower(email) = ${email})` : [];
    if (!isOwner && invites.length === 0 && !access) throw new HttpError(403, 'Q is invite-only');
    await sql.begin(async (tx) => {
      await tx`insert into catch.members (user_id, display_name, is_default_owner)
               values (${user.id}, ${user.user_metadata?.name ?? email.split('@')[0]}, ${isOwner})`;
      for (const inv of invites) {
        await tx`insert into catch.group_members (group_id, user_id) values (${inv.group_id}, ${user.id}) on conflict do nothing`;
        await tx`update catch.group_invites set accepted_at = now() where id = ${inv.id}`;
      }
      if (access) {
        // Claimed once: a second sign-in racing for the same key finds it used and is turned away.
        const [claimed] = await tx`update catch.access_invites set used_by = ${user.id}, used_at = now()
                                   where id = ${access.id} and used_at is null returning id`;
        if (!claimed && !isOwner && invites.length === 0) throw new HttpError(403, 'Q is invite-only');
        if (claimed && access.group_id) {
          await tx`insert into catch.group_members (group_id, user_id) values (${access.group_id}, ${user.id}) on conflict do nothing`;
        }
      }
      await tx`update catch.access_requests set handled_at = coalesce(handled_at, now()) where lower(email) = ${email}`;
    });
  }
  return { userId: user.id, email, canWrite: true };
}

async function homesAndRanges(userId: string): Promise<{ homes: Home[]; ranges: Ranges }> {
  const homes = (await sql`select id, label, lat, lng from catch.homes where user_id = ${userId}`) as unknown as Home[];
  const [m] = await sql`select local_miles, road_trip_miles from catch.members where user_id = ${userId}`;
  return {
    homes,
    ranges: { localMiles: m?.local_miles ?? DEFAULT_RANGES.localMiles, roadTripMiles: m?.road_trip_miles ?? DEFAULT_RANGES.roadTripMiles },
  };
}

// Everything the caller may see: their own pile plus whatever their groups have shared.
async function visibleItems(userId: string, opts: { status?: string | null; tag?: string | null; q?: string | null; id?: string | null }) {
  const status = opts.status ?? null, tag = opts.tag ?? null, q = opts.q?.trim() || null, id = opts.id ?? null;
  return await sql`
    with mine as (
      select entity_id, list_status, tags, private from catch.user_items where user_id = ${userId}
    ), shared as (
      select gs.entity_id,
             json_agg(json_build_object('group', g.name, 'group_id', g.id, 'by', coalesce(m.display_name, 'someone'), 'mine', gs.shared_by = ${userId},
                                        'note', gs.note, 'at', gs.shared_at)
                      order by gs.shared_at desc) as shares
      from catch.group_shares gs
      join catch.group_members gm on gm.group_id = gs.group_id and gm.user_id = ${userId}
      join catch.groups g on g.id = gs.group_id
      left join catch.members m on m.user_id = gs.shared_by
      group by gs.entity_id
    ), vis as (
      select coalesce(mine.entity_id, shared.entity_id) as entity_id,
             coalesce(mine.list_status, 'to_do') as list_status,
             coalesce(mine.tags, '{}') as tags,
             mine.entity_id is not null as saved,
             coalesce(mine.private, false) as private,
             shared.shares
      from mine full join shared on shared.entity_id = mine.entity_id
    )
    select e.id, e.kind, e.intent, e.title, e.creator, e.year, e.url, e.links, e.address, e.lat, e.lng, coalesce(e.topics, '{}') as topics, e.subtype,
           e.expires_at, e.price_text, e.design_library_id is not null as in_library, e.details->'library' as library, e.imdb_id, e.openlibrary_work_id,
           vis.list_status as status, vis.tags, vis.saved, vis.private, vis.shares,
           -- You added it if one of your own screenshots found it, or it's in your pile and nobody else shared it with you.
           (exists (select 1 from catch.sightings s join catch.captures c on c.id = s.capture_id
                    where s.entity_id = e.id
                      and (c.owner_id = ${userId}
                           or exists (select 1 from catch.capture_senders cs where cs.capture_id = c.id and cs.user_id = ${userId})))
            or (vis.saved and not exists (select 1 from json_array_elements(coalesce(vis.shares, '[]'::json)) x where not (x->>'mine')::boolean))
           ) as added_by_me,
           (select count(*)::int from catch.sightings s where s.entity_id = e.id) as times_seen,
           last.captured_at as last_seen, last.image_path
    from vis
    join catch.entities e on e.id = vis.entity_id
    left join lateral (
      select c.captured_at, c.image_path from catch.sightings s join catch.captures c on c.id = s.capture_id
      where s.entity_id = e.id order by c.captured_at desc limit 1
    ) last on true
    where (${id}::uuid is null or e.id = ${id}::uuid)
      -- Things you moved to the Design Library leave your lists; Activity lists them under status 'library'.
      and (${id}::uuid is not null
           or (coalesce(e.details->'library'->>'by', '') = ${userId}::text
               and e.details->'library'->>'status' in ('queued', 'done', 'removed')) = (${status}::text is not distinct from 'library'))
      -- The To do list keeps your done items too (shown at the bottom); Done and Skipped show only those.
      and (${status}::text is null or ${status}::text = 'library' or vis.list_status = ${status}::text
           or (${status}::text = 'to_do' and vis.list_status = 'done'))
      and (${tag}::text is null or ${tag}::text = any(vis.tags))
      and (${q}::text is null
           or e.search @@ websearch_to_tsquery('simple', ${q}::text)
           or extensions.word_similarity(${q}::text, e.title) > 0.4
           or array_to_string(vis.tags, ' ') ilike '%' || ${q}::text || '%'
           or exists (select 1 from catch.sightings s where s.entity_id = e.id
                      and (s.evidence ilike '%' || ${q}::text || '%' or s.title_seen ilike '%' || ${q}::text || '%')))
    order by last.captured_at desc nulls last
    limit 500`;
}

async function signImages(paths: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  const out = new Map<string, string>();
  if (unique.length === 0) return out;
  const { data } = await admin.storage.from('catches').createSignedUrls(unique, 600);
  for (const d of data ?? []) if (d.path && d.signedUrl) out.set(d.path, d.signedUrl);
  return out;
}

// Free geocoding from OpenStreetMap: Nominatim first (max 1 request a second, per its usage policy), then Photon.
// Runs in the background after a response, a few places and events at a time, so they gain coordinates as the pile is used.
// Only a clean "nothing found" from both is recorded as a miss (retried after 30 days); a blocked or failed request retries next day.
function geocodeQueries(address: string): string[] {
  // Drop asides like "(Inner Richmond)" and words like "near", then fall back one level (street → town), no further.
  const parts = address.replace(/\([^)]*\)/g, ' ').split(',')
    .map((p) => p.replace(/^\s*(near|outside|off)\s+/i, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const out = [parts.join(', ')];
  if (parts.length > 2) out.push(parts.slice(1).join(', '));
  return [...new Set(out)];
}

type Hit = { lat: number; lng: number; by: string } | null;

// The web app geocodes in the browser (OpenStreetMap's geocoders turn away requests from Supabase's servers)
// and sends the result; take it only if it's a real coordinate.
function sentPoint(body: Record<string, unknown>): { lat: number; lng: number } | null {
  const lat = Number(body.lat), lng = Number(body.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && body.lat != null && body.lng != null
    ? { lat, lng } : null;
}
async function lookup(q: string): Promise<{ hit: Hit; failed: boolean }> {
  let failed = false;
  const n = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: 'json', limit: '1' })}`,
    { headers: { 'user-agent': 'q-catch/0.1 (q.selflux.com)' } }).catch(() => null);
  if (n?.ok) {
    const h = (await n.json())[0];
    if (h) return { hit: { lat: Number(h.lat), lng: Number(h.lon), by: 'nominatim' }, failed: false };
  } else failed = true;
  const p = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams({ q, limit: '1' })}`).catch(() => null);
  if (p?.ok) {
    const c = (await p.json()).features?.[0]?.geometry?.coordinates;
    if (c) return { hit: { lat: Number(c[1]), lng: Number(c[0]), by: 'photon' }, failed: false };
    return { hit: null, failed };
  }
  return { hit: null, failed: true };
}

let geocoding = false;
async function geocodeMissing(limit = 5) {
  if (geocoding) return;
  geocoding = true;
  try {
    const rows = await sql`
      select id, address from catch.entities
      where kind in ('place', 'event') and lat is null and address is not null
        and (geocoded_at is null
          or (geocoded_by = 'error' and geocoded_at < now() - interval '1 day')
          or geocoded_at < now() - interval '30 days')
      order by geocoded_at nulls first
      limit ${limit}`;
    for (const r of rows) {
      let hit: Hit = null, failed = false;
      for (const q of geocodeQueries(r.address)) {
        const res = await lookup(q);
        failed ||= res.failed;
        await new Promise((ok) => setTimeout(ok, 1100));
        if (res.hit) { hit = res.hit; break; }
      }
      await sql`
        update catch.entities set lat = ${hit?.lat ?? null}, lng = ${hit?.lng ?? null},
          geocoded_by = ${hit ? hit.by : failed ? 'error' : 'none'}, geocoded_at = now()
        where id = ${r.id}`;
    }
  } finally {
    geocoding = false;
  }
}

async function decorate(userId: string, rows: Record<string, unknown>[]) {
  const { homes, ranges } = await homesAndRanges(userId);
  const urls = await signImages(rows.map((r) => r.image_path as string | null));
  return rows.map((r) => {
    const placement = placeEntity(r as never, homes, ranges);
    const { image_path, ...rest } = r;
    return { ...rest, ...placement, image_url: image_path ? urls.get(image_path as string) ?? null : null };
  });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function assertVisible(userId: string, entityId: string) {
  const rows = await visibleItems(userId, { id: entityId });
  if (rows.length === 0) throw new HttpError(404, 'not found');
}

// Files a queued catch in the Design Library the way the 1,087 posters were filed: the original and a JPEG thumbnail
// in DesignReferences/<Folder>/original|thumbnails/<name>, a description, style tags, size, aspect ratio and orientation.
async function fileInLibrary(entityId: string, form: FormData) {
  const [e] = await sql`
    select e.id, e.title, e.design_library_id, e.details->'library' as library, last.image_path, last.ig_post_url, last.captured_at
    from catch.entities e
    left join lateral (select c.image_path, c.ig_post_url, c.captured_at from catch.sightings s join catch.captures c on c.id = s.capture_id
                       where s.entity_id = e.id and c.image_path is not null order by c.captured_at desc limit 1) last on true
    where e.id = ${entityId}`;
  if (!e) throw new HttpError(404, 'not found');
  if (e.design_library_id) return { ok: true, design_library_id: e.design_library_id, already: true };
  if (e.library?.status !== 'queued') throw new HttpError(409, 'not waiting for the library');
  if (!e.image_path) throw new HttpError(400, 'no image');
  const thumb = form.get('thumbnail');
  if (!(thumb instanceof File) || thumb.size === 0 || thumb.size > 2_000_000) throw new HttpError(400, 'thumbnail must be a JPEG under 2 MB');
  const description = String(form.get('description') ?? '').trim().slice(0, 600);
  if (!description) throw new HttpError(400, 'description is required');
  let sent: unknown = [];
  try { sent = JSON.parse(String(form.get('tags') ?? '[]')); } catch { throw new HttpError(400, 'tags must be a JSON array'); }
  const tags = [...new Set([...cleanTags(sent), ...cleanTags(e.library.tags)])];
  if (tags.length === 0) throw new HttpError(400, 'tags are required');

  // The Mac mini sends the artwork cut out of the screenshot (no status bar, caption or comments) as `original`.
  // Without one, the screenshot itself is filed.
  const sentOriginal = form.get('original');
  let blob: Blob;
  if (sentOriginal instanceof File && sentOriginal.size > 0) {
    if (sentOriginal.size > 15_000_000) throw new HttpError(400, 'original must be under 15 MB');
    blob = sentOriginal;
  } else {
    const { data, error: dl } = await admin.storage.from('catches').download(e.image_path);
    if (dl || !data) throw new HttpError(502, 'could not read the image');
    blob = data;
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const size = imageSize(bytes);
  if (!size) throw new HttpError(400, 'could not read the image size');
  const thumbBytes = new Uint8Array(await thumb.arrayBuffer());
  if (!(thumbBytes[0] === 0xff && thumbBytes[1] === 0xd8)) throw new HttpError(400, 'thumbnail must be a JPEG');

  const ext = bytes[0] === 0x89 ? 'png' : bytes[0] === 0xff ? 'jpg' : bytes[0] === 0x52 ? 'webp' : null;
  if (!ext) throw new HttpError(400, 'original must be a JPEG, PNG or WebP');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
  // Pieces added with category 'auto' take the category the Mac mini picked.
  const category = isCategory(e.library.category) ? e.library.category
    : isCategory(form.get('category')) ? form.get('category') as string : 'reference';
  const folder = LIBRARY_FOLDERS[category as keyof typeof LIBRARY_FOLDERS] ?? 'Reference';
  const name = `${hash}.${ext}`, thumbName = `${hash}.jpg`;
  const bucket = admin.storage.from('DesignReferences');
  const up1 = await bucket.upload(`${folder}/original/${name}`, bytes, { contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`, upsert: true });
  const up2 = await bucket.upload(`${folder}/thumbnails/${thumbName}`, thumbBytes, { contentType: 'image/jpeg', upsert: true });
  if (up1.error || up2.error) throw new HttpError(502, 'could not save to the Design Library bucket');
  const publicUrl = (p: string) => bucket.getPublicUrl(p).data.publicUrl;

  // Moodboard fields the first 1,087 rows never had: the dominant colour, overall tone, contrast and lettering.
  const hex = String(form.get('primary_color') ?? '').trim().toLowerCase();
  const primaryColor = /^#[0-9a-f]{6}$/.test(hex) ? hex : null;
  const tone = String(form.get('brightness') ?? '').trim().toLowerCase();
  const brightness = ['light', 'mid', 'dark'].includes(tone) ? tone : null;
  const highContrast = form.get('high_contrast') === 'true', hasTypography = form.get('has_typography') === 'true';
  const caught = e.captured_at ? new Date(e.captured_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;
  const row = await sql.begin(async (tx) => {
    const [r] = await tx`
      insert into public.design_library (filename, media_type, original_url, thumbnail_url, description, tags, orientation,
                                         width, height, aspect_ratio, source_url, notes,
                                         primary_color, brightness, high_contrast, has_typography)
      values (${name}, ${category}, ${publicUrl(`${folder}/original/${name}`)}, ${publicUrl(`${folder}/thumbnails/${thumbName}`)},
              ${description}, ${sql.array(tags)}, ${orientation(size.width, size.height)}, ${size.width}, ${size.height},
              ${Math.round((size.width / size.height) * 100) / 100}, ${e.library.source_url ?? e.ig_post_url ?? null},
              ${e.library.via === 'add' ? `Added ${caught ?? ''}`.trim() : `From Q: ${e.title}${caught ? `, caught ${caught}` : ''}`},
              ${primaryColor}, ${brightness}, ${highContrast}, ${hasTypography})
      returning id`;
    await tx`update catch.entities set design_library_id = ${r.id},
               details = jsonb_set(details, '{library}', (details->'library') || jsonb_build_object('status', 'done', 'filed_at', now(), 'category', ${category}::text)),
               updated_at = now()
             where id = ${entityId}`;
    return r;
  });
  return { ok: true, design_library_id: row.id };
}

// Pieces added in the Design Library itself. Each one becomes a capture (the image, kept in the catches bucket),
// a design entity queued for the library, and the sighting that joins them, so GET /library/queue serves it to the
// Mac mini exactly like a Move from Q. No user_items row, so it never shows in anyone's Q.
type LibraryUpload = { bytes: Uint8Array; type: string; name: string | null; source: string | null };
const LIBRARY_MAX_BYTES = 15 * 1024 * 1024;

async function fetchImage(link: string): Promise<LibraryUpload | string> {
  let url: URL;
  try { url = new URL(link); } catch { return "That link doesn't look right."; }
  if (!/^https?:$/.test(url.protocol)) return "That link doesn't look right.";
  const get = (u: string) => fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(15_000),
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; SelfluxDesignLibrary/1.0)', accept: 'text/html,image/*;q=0.9,*/*;q=0.5' } });
  try {
    let res = await get(url.href);
    if (!res.ok) return `Couldn't open that link (${res.status}).`;
    let type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (type === 'text/html' || type === 'application/xhtml+xml') {
      const img = pageImage(await res.text(), res.url);
      if (!img) return "That page doesn't name a main image. Save the image and drop it in instead.";
      res = await get(img);
      if (!res.ok) return `Couldn't download the page's image (${res.status}).`;
      type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > LIBRARY_MAX_BYTES) return 'That image is over 15 MB.';
    const sniffed = imageType(bytes) ?? (IMAGE_TYPES[type] ? type : null);
    if (!sniffed) return "That link isn't an image or a page with one.";
    return { bytes, type: sniffed, name: decodeURIComponent(new URL(res.url).pathname.split('/').pop() ?? ''), source: url.href };
  } catch {
    return "Couldn't open that link.";
  }
}

async function addToLibrary(userId: string, form: FormData) {
  const wanted = String(form.get('category') ?? 'auto');
  const category = wanted === 'auto' || isCategory(wanted) ? wanted : null;
  if (!category) throw new HttpError(400, `category must be auto or one of ${LIBRARY_CATEGORIES.join(', ')}`);
  // Tags picked in the Add sheet. The library step still looks at every image and adds its own; these are kept as well.
  let picked: unknown = [];
  try { picked = JSON.parse(String(form.get('tags') ?? '[]')); } catch { throw new HttpError(400, 'tags must be a JSON array'); }
  const tags = cleanTags(picked);
  const results: { name: string | null; status: 'queued' | 'already' | 'rejected'; error?: string }[] = [];
  const uploads: LibraryUpload[] = [];
  const files = form.getAll('file').filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 20) throw new HttpError(400, 'send at most 20 images at a time');
  for (const f of files) {
    if (f.size > LIBRARY_MAX_BYTES) { results.push({ name: f.name, status: 'rejected', error: 'over 15 MB' }); continue; }
    const bytes = new Uint8Array(await f.arrayBuffer());
    const type = imageType(bytes) ?? (IMAGE_TYPES[f.type] ? f.type : null);
    if (!type) { results.push({ name: f.name, status: 'rejected', error: 'not an image' }); continue; }
    uploads.push({ bytes, type, name: f.name, source: null });
  }
  const link = String(form.get('text') ?? '').trim();
  if (link) {
    const got = await fetchImage(link);
    if (typeof got === 'string') results.push({ name: link, status: 'rejected', error: got });
    else uploads.push(got);
  }
  if (uploads.length === 0 && results.length === 0) throw new HttpError(400, 'add an image or a link');

  for (const u of uploads) {
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', u.bytes as BufferSource))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const [seen] = await sql`
      select c.id, e.design_library_id, e.details->'library'->>'status' as status
      from catch.captures c
      left join catch.sightings s on s.capture_id = c.id
      left join catch.entities e on e.id = s.entity_id
      where c.image_sha256 = ${sha} and (e.design_library_id is not null or e.details->'library'->>'status' in ('queued', 'done'))
      limit 1`;
    if (seen) { results.push({ name: u.name, status: 'already' }); continue; }
    const ext = IMAGE_TYPES[u.type] ?? 'jpg';
    const now = new Date();
    const path = `library/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${sha}.${ext}`;
    const up = await admin.storage.from('catches').upload(path, u.bytes, { contentType: u.type, upsert: true });
    if (up.error) { results.push({ name: u.name, status: 'rejected', error: 'could not save the image' }); continue; }
    const title = titleFromFile(u.name);
    const entry = { status: 'queued', category, by: userId, at: now.toISOString(), via: 'add', tags,
                    ...(u.source ? { source_url: u.source } : {}) };
    await sql.begin(async (tx) => {
      // status 'done': the catch run must not read it as a screenshot of things to do.
      const [c] = await tx`
        insert into catch.captures (source, owner_id, image_path, image_sha256, status, processed_at, note)
        values ('web', ${userId}, ${path}, ${sha}, 'done', now(), 'Added in the Design Library')
        on conflict do nothing returning id`;
      const captureId = c?.id ?? (await tx`select id from catch.captures where image_sha256 = ${sha}`)[0].id;
      const [e] = await tx`
        insert into catch.entities (kind, title, url, details)
        values ('design', ${title}, ${u.source}, ${sql.json({ library: entry })}) returning id`;
      await tx`insert into catch.sightings (capture_id, entity_id, kind, title_seen, status)
               values (${captureId}, ${e.id}, 'design', ${title}, 'confirmed')`;
      // The sightings trigger puts every new sighting in its owner's pile and shares it with their group.
      // A library add isn't a thing to do, so take it back out of both.
      await tx`delete from catch.group_shares where entity_id = ${e.id}`;
      await tx`delete from catch.user_items where entity_id = ${e.id}`;
    });
    results.push({ name: u.name, status: 'queued' });
  }
  return { results, queued: results.filter((r) => r.status === 'queued').length };
}

// Deletes pieces from public.design_library. Moodboards lose them; photo edits and sketchbook posts keep their own
// images (their source_id goes null). The Q item a piece came from is marked 'removed' (not put back in anyone's
// lists), so adding the same image again works. Images go from the bucket last, and only those no other row uses.
async function deleteFromLibrary(ids: string[]) {
  const rows = await sql.begin(async (tx) => {
    const gone = await tx`delete from public.design_library where id = any(${ids}::uuid[]) returning id, original_url, thumbnail_url`;
    if (gone.length === 0) return gone;
    const goneIds = gone.map((r) => r.id);
    await tx`update public.moodboards set item_ids = array(select x from unnest(item_ids) x where x <> all(${goneIds}::uuid[]))
             where item_ids && ${goneIds}::uuid[]`;
    await tx`update catch.entities set design_library_id = null,
               details = jsonb_set(details, '{library}', (details->'library') || jsonb_build_object('status', 'removed', 'removed_at', now())),
               updated_at = now()
             where design_library_id = any(${goneIds}::uuid[])`;
    return gone;
  });
  const urls = [...new Set(rows.flatMap((r) => [r.original_url, r.thumbnail_url]).filter(Boolean))] as string[];
  const stillUsed = urls.length
    ? new Set((await sql`select original_url as u from public.design_library where original_url = any(${urls})
                         union select thumbnail_url from public.design_library where thumbnail_url = any(${urls})`).map((r) => r.u))
    : new Set();
  const paths = urls.filter((u) => !stillUsed.has(u)).map(libraryObjectPath).filter((p): p is string => !!p);
  let imagesRemoved = 0;
  if (paths.length) {
    const { data, error } = await admin.storage.from('DesignReferences').remove(paths);
    if (error) console.error(`library delete: images not removed: ${error.message}`);
    imagesRemoved = data?.length ?? 0;
  }
  console.log(`library delete: ${rows.length} of ${ids.length} pieces, ${imagesRemoved} images`);
  return { deleted: rows.map((r) => r.id), images_removed: imagesRemoved };
}

async function recategorizeInLibrary(ids: string[], category: string) {
  const rows = await sql.begin(async (tx) => {
    const moved = await tx`update public.design_library set media_type = ${category}, updated_at = now()
                           where id = any(${ids}::uuid[]) and media_type is distinct from ${category} returning id`;
    // A piece moved here from Q remembers its category on the Q side too.
    if (moved.length) {
      await tx`update catch.entities set details = jsonb_set(details, '{library,category}', to_jsonb(${category}::text)), updated_at = now()
               where design_library_id = any(${moved.map((r) => r.id)}::uuid[]) and details ? 'library'`;
    }
    return moved;
  });
  console.log(`library category: ${rows.length} of ${ids.length} pieces to ${category}`);
  return { moved: rows.map((r) => r.id), category };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...cors(req) } });
}

async function route(req: Request, caller: Caller, path: string[], url: URL): Promise<unknown> {
  const write = () => { if (!caller.canWrite) throw new HttpError(403, 'this token is read-only'); };
  const sessionOnly = () => { if (caller.email === null) throw new HttpError(403, 'sign in on q.selflux.com to do this'); };

  // POST /captures  — multipart: file (one or more images), url, text, title, note. Or JSON {url, note}.
  // Used by the Add screen, the home-screen share target and the iPhone Shortcut (personal token).
  if (req.method === 'POST' && path[0] === 'captures' && !path[1]) {
    write();
    const isForm = (req.headers.get('content-type') ?? '').includes('multipart/form-data');
    const form = isForm ? await req.formData() : null;
    const uploads = form
      ? await uploadsFromForm(form)
      : await req.json().then((b) => [{ url: b.url ?? null, note: b.note ?? null }]).catch(() => []);
    // backlog=1: part of a bulk send of old screenshots from the web app (see GET /captures/backlog).
    const backlog = form?.get('backlog') === '1' && caller.email !== null;
    const source = backlog ? 'export' : caller.email === null ? 'shortcut' : 'web';
    const results = [];
    for (const u of uploads) results.push(await ingest(sql, admin, caller.userId, source, u));
    const queued = results.filter((r) => r.status === 'queued').length;
    // Outcome only, never the link or note, so a turned-down share can be diagnosed from the logs.
    console.log(`captures: ${source} ${results.map((r) => r.status + (r.error ? ` (${r.error})` : '')).join(', ') || 'nothing sent'}`);
    return { results, queued, remaining_today: await remainingToday(sql, caller.userId) };
  }

  // GET /library/queue?limit=  — what the Mac mini's library step should file next (library owners' tokens only).
  // POST /library/:id/done  multipart: original (the artwork, cropped), thumbnail (JPEG), description, tags (JSON array),
  // and optionally primary_color (#hex), brightness (light|mid|dark), high_contrast, has_typography (true|false)  — file it in public.design_library.
  if (path[0] === 'library') {
    if (!adminIds().has(caller.userId)) throw new HttpError(404, 'no such route');
    if (req.method === 'GET' && path[1] === 'queue') {
      const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 10, 1), 50);
      const rows = await sql`
        select e.id, e.kind, e.subtype, e.title, e.creator, e.url, e.details->'library' as library, last.image_path, last.ig_post_url, last.note
        from catch.entities e
        join lateral (select c.image_path, c.ig_post_url, c.note from catch.sightings s join catch.captures c on c.id = s.capture_id
                      where s.entity_id = e.id and c.image_path is not null order by c.captured_at desc limit 1) last on true
        where e.details->'library'->>'status' = 'queued' and e.design_library_id is null
        order by e.details->'library'->>'at' limit ${limit}`;
      const urls = await signImages(rows.map((r) => r.image_path));
      return { items: rows.map(({ image_path, ...r }) => ({ ...r, image_url: urls.get(image_path) ?? null })) };
    }
    if (req.method === 'POST' && UUID.test(path[1] ?? '') && path[2] === 'done') {
      write();
      return await fileInLibrary(path[1], await req.formData());
    }
    // POST /library/add  multipart: file (up to 20 images), text (a link to an image or a page), category (or 'auto'),
    // tags (optional JSON array, kept alongside the tags the library step writes).
    // The Design Library's own Add sheet. Each piece waits in the same queue as a Move from Q, so the Mac mini's
    // library step describes, tags and files it; nothing here touches public.design_library.
    if (req.method === 'POST' && path[1] === 'add' && !path[2]) {
      write();
      return await addToLibrary(caller.userId, await req.formData());
    }
    // POST /library/delete {ids: uuid[]}  — the Design Library's Delete (photo details, or many from Select).
    // Removes the rows, their images in the DesignReferences bucket and their places in moodboards.
    if (req.method === 'POST' && path[1] === 'delete' && !path[2]) {
      write();
      const body = await req.json().catch(() => ({}));
      const ids = [...new Set(Array.isArray(body.ids) ? body.ids.map(String) : [])] as string[];
      if (ids.length === 0 || ids.length > 100 || !ids.every((id) => UUID.test(id))) throw new HttpError(400, 'send ids: 1 to 100 piece ids');
      return await deleteFromLibrary(ids);
    }
    // POST /library/category {ids: uuid[], category}  — the Design Library's Category picker (details, or many from Select).
    // Changes design_library.media_type only; the images stay where they are.
    if (req.method === 'POST' && path[1] === 'category' && !path[2]) {
      write();
      const body = await req.json().catch(() => ({}));
      const ids = [...new Set(Array.isArray(body.ids) ? body.ids.map(String) : [])] as string[];
      if (ids.length === 0 || ids.length > 100 || !ids.every((id) => UUID.test(id))) throw new HttpError(400, 'send ids: 1 to 100 piece ids');
      if (!isCategory(body.category)) throw new HttpError(400, `category must be one of ${LIBRARY_CATEGORIES.join(', ')}`);
      return await recategorizeInLibrary(ids, body.category);
    }
    // GET /library/waiting  — how many added pieces the library step hasn't filed yet.
    if (req.method === 'GET' && path[1] === 'waiting') {
      const [c] = await sql`select count(*)::int as waiting from catch.entities
                            where details->'library'->>'via' = 'add' and details->'library'->>'status' = 'queued' and design_library_id is null`;
      return c;
    }
    throw new HttpError(404, 'no such route');
  }

  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

  // GET /captures/backlog  — how far along my backlog is: sent, still waiting, read, things found, ignored.
  // Screenshots that found nothing are deleted from storage here, a batch per call, once they've been read.
  if (req.method === 'GET' && path[0] === 'captures' && path[1] === 'backlog') {
    const empty = await sql`
      select id, image_path from catch.captures
      where owner_id = ${caller.userId} and source = 'export' and status = 'no_items' and image_path is not null
      limit 100`;
    if (empty.length) {
      const { error } = await admin.storage.from('catches').remove(empty.map((r) => r.image_path as string));
      if (!error) {
        await sql`update catch.captures set image_path = null, signed_url = null, signed_url_expires_at = null
                  where id in ${sql(empty.map((r) => r.id as string))}`;
      }
    }
    const [c] = await sql`
      select count(*)::int as sent,
             count(*) filter (where status in ('new', 'processing'))::int as waiting,
             count(*) filter (where status = 'done')::int as found,
             count(*) filter (where status = 'no_items')::int as ignored,
             count(*) filter (where status = 'error')::int as failed,
             max(captured_at) as last_sent_at
      from catch.captures where owner_id = ${caller.userId} and source = 'export'`;
    const [t] = await sql`
      select count(distinct s.entity_id)::int as things
      from catch.sightings s join catch.captures c on c.id = s.capture_id
      where c.owner_id = ${caller.userId} and c.source = 'export' and s.entity_id is not null`;
    return { ...c, things: t.things, left: await backlogLeft(sql, caller.userId), limit: BACKLOG_LIMIT };
  }

  // GET /captures  — what I've sent lately, and whether it has been read yet
  if (req.method === 'GET' && path[0] === 'captures' && !path[1]) {
    const rows = await sql`
      select c.id, c.source, c.status, c.captured_at, c.processed_at, c.ig_post_url, c.note, c.image_path,
             (select count(*)::int from catch.sightings s where s.capture_id = c.id and s.entity_id is not null) as items
      from catch.captures c
      where (c.owner_id = ${caller.userId}
         or c.id in (select capture_id from catch.capture_senders where user_id = ${caller.userId}))
        and c.source <> 'export' -- a backlog would fill this list; it has its own toast
        and c.note is distinct from 'Added in the Design Library'
      order by c.captured_at desc limit 30`;
    const urls = await signImages(rows.map((r) => r.image_path));
    return {
      captures: rows.map(({ image_path, ...r }) => ({ ...r, image_url: image_path ? urls.get(image_path) ?? null : null })),
      remaining_today: await remainingToday(sql, caller.userId),
    };
  }

  // Personal tokens for the iPhone Shortcut and agents. Made and revoked only from a signed-in session.
  // GET /tokens   POST /tokens {name, scope}   POST /tokens/:id/revoke
  if (path[0] === 'tokens') {
    sessionOnly();
    if (req.method === 'GET' && !path[1]) {
      return { tokens: await sql`
        select id, name, scope, created_at, last_used_at from catch.api_tokens
        where user_id = ${caller.userId} and revoked_at is null order by created_at desc` };
    }
    if (req.method === 'POST' && !path[1]) {
      const name = String(body.name ?? '').trim().slice(0, 60) || 'Add to your Q';
      const scope = body.scope === 'read' ? 'read' : 'read_write';
      const raw = new Uint8Array(24);
      crypto.getRandomValues(raw);
      const token = 'q_' + [...raw].map((b) => b.toString(16).padStart(2, '0')).join('');
      const [row] = await sql`
        insert into catch.api_tokens (user_id, name, token_hash, scope)
        values (${caller.userId}, ${name}, ${await sha256Hex(token)}, ${scope}) returning id, name, scope, created_at`;
      return { token, ...row }; // the token is shown once and never stored
    }
    if (req.method === 'POST' && path[2] === 'revoke') {
      await sql`update catch.api_tokens set revoked_at = now() where id = ${path[1]} and user_id = ${caller.userId}`;
      return { ok: true };
    }
  }

  // GET /me  (only /me itself: /me/notices and /me/export have their own handlers below)
  if (req.method === 'GET' && path[0] === 'me' && !path[1]) {
    const [m] = await sql`select user_id, display_name, first_name, last_name, onboarded_at, local_miles, road_trip_miles, share_group_id, tab_order from catch.members where user_id = ${caller.userId}`;
    const { homes } = await homesAndRanges(caller.userId);
    const groups = await sql`select g.id, g.name, gm.role from catch.groups g join catch.group_members gm on gm.group_id = g.id where gm.user_id = ${caller.userId}`;
    return { member: m, homes, groups, tabs: TABS, admin: caller.email !== null && adminIds().has(caller.userId) };
  }

  // POST /me/profile {first_name, last_name?, location?}  — the first-run step, and later edits.
  // A location becomes a home (geocoded the same way as places); a miss is reported, not fatal.
  if (req.method === 'POST' && path[0] === 'me' && path[1] === 'profile') {
    write();
    const first = String(body.first_name ?? '').trim().slice(0, 40);
    const last = String(body.last_name ?? '').trim().slice(0, 40) || null;
    const location = String(body.location ?? '').trim().slice(0, 120);
    if (!first) throw new HttpError(400, 'first name is required');
    await sql`
      update catch.members set first_name = ${first}, last_name = ${last}, display_name = ${first},
        onboarded_at = coalesce(onboarded_at, now())
      where user_id = ${caller.userId}`;
    let home = null;
    if (location) {
      const sent = sentPoint(body);
      let hit: Hit = sent ? { ...sent, by: 'browser' } : null;
      if (!hit) for (const q of geocodeQueries(location)) { hit = (await lookup(q)).hit; if (hit) break; }
      if (hit) {
        [home] = await sql`
          insert into catch.homes (user_id, label, lat, lng) values (${caller.userId}, ${location.split(',')[0].trim()}, ${hit.lat}, ${hit.lng})
          returning id, label, lat, lng`;
      }
    }
    return { ok: true, home, location_found: location ? home !== null : null };
  }

  // POST /me/sharing {group_id | null}  — the group your new catches are shared with automatically
  if (req.method === 'POST' && path[0] === 'me' && path[1] === 'sharing') {
    write();
    const groupId = body.group_id == null ? null : String(body.group_id);
    if (groupId !== null) {
      if (!UUID.test(groupId)) throw new HttpError(400, 'group_id must be a group id or null');
      const [gm] = await sql`select 1 from catch.group_members where group_id = ${groupId} and user_id = ${caller.userId}`;
      if (!gm) throw new HttpError(404, 'group not found');
    }
    await sql`update catch.members set share_group_id = ${groupId} where user_id = ${caller.userId}`;
    return { ok: true, share_group_id: groupId };
  }

  // POST /me/tab-order {order: string[]}  — the tabs in the order this person wants them, left to right. Unknown ids are dropped.
  if (req.method === 'POST' && path[0] === 'me' && path[1] === 'tab-order') {
    write();
    if (!Array.isArray(body.order)) throw new HttpError(400, 'order must be an array of tab ids');
    const order = [...new Set(body.order.map(String))].filter((id) => (TABS as readonly string[]).includes(id));
    await sql`update catch.members set tab_order = ${sql.array(order as string[])} where user_id = ${caller.userId}`;
    return { ok: true, tab_order: order };
  }

  // GET /me/notices  — things that happened to you in a shared Q while you were away (removed, or the Q was deleted).
  // POST /me/notices/:id/seen  — Shared Qs shows each one once.
  if (path[0] === 'me' && path[1] === 'notices') {
    if (req.method === 'GET' && !path[2]) {
      return { notices: await sql`
        select id, kind, group_name, actor_name, things, created_at from catch.group_events
        where user_id = ${caller.userId} and seen_at is null order by created_at desc limit 20` };
    }
    if (req.method === 'POST' && UUID.test(path[2] ?? '') && path[3] === 'seen') {
      write();
      await sql`update catch.group_events set seen_at = now() where id = ${path[2]} and user_id = ${caller.userId}`;
      return { ok: true };
    }
  }

  // GET /me/export  — everything in your own Q as a CSV, one row per thing. Signed-in sessions only.
  if (req.method === 'GET' && path[0] === 'me' && path[1] === 'export') {
    sessionOnly();
    const { homes, ranges } = await homesAndRanges(caller.userId);
    const rows = await sql`
      select e.id, e.kind, e.title, e.creator, e.year, e.url, e.address, e.lat, e.lng, e.expires_at, e.price_text, e.topics, e.intent,
             ui.list_status, ui.done_at, ui.tags, ui.notes, ui.saved_at,
             (select string_agg(distinct g.name, '; ') from catch.group_shares gs join catch.groups g on g.id = gs.group_id
               where gs.entity_id = e.id and gs.shared_by = ${caller.userId}) as shared_in
      from catch.user_items ui join catch.entities e on e.id = ui.entity_id
      where ui.user_id = ${caller.userId}
      order by ui.saved_at desc nulls last`;
    const cell = (v: unknown) => {
      const t = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join('; ') : String(v);
      return /[",\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
    };
    const STATUS: Record<string, string> = { to_do: 'To do', done: 'Done', dismissed: 'Skipped' };
    const head = ['Title', 'Tab', 'Kind', 'Status', 'By', 'Year', 'Link', 'Address', 'Date', 'Price', 'Tags', 'Notes', 'Shared in', 'Added', 'Done'];
    const lines = rows.map((r) => [
      r.title, placeEntity(r as never, homes, ranges).tab, r.kind, STATUS[r.list_status] ?? r.list_status, r.creator, r.year, r.url, r.address,
      r.expires_at, r.price_text, r.tags, r.notes, r.shared_in, r.saved_at, r.done_at,
    ].map(cell).join(','));
    const day = new Date().toISOString().slice(0, 10);
    return { filename: `q-${day}.csv`, rows: rows.length, csv: [head.join(','), ...lines].join('\r\n') + '\r\n' };
  }

  // POST /me/delete {confirm: 'DELETE'}  — delete your account. Signed-in sessions only, never the default owner.
  // Shared Qs you own pass to the member who joined first after you (or are deleted if nobody else is in them);
  // your shares, screenshots and sign-in go. Things others saved to their own lists stay with them.
  if (req.method === 'POST' && path[0] === 'me' && path[1] === 'delete') {
    sessionOnly(); write();
    if (body.confirm !== 'DELETE') throw new HttpError(400, 'type DELETE to confirm');
    const [m] = await sql`select is_default_owner, coalesce(first_name, display_name, 'Someone') as name from catch.members where user_id = ${caller.userId}`;
    if (m?.is_default_owner) throw new HttpError(400, "the owner's account can't be deleted from the app");
    const images: string[] = [];
    await sql.begin(async (tx) => {
      const owned = await tx`select id, name from catch.groups where owner_id = ${caller.userId}`;
      for (const g of owned) {
        const [next] = await tx`
          select user_id from catch.group_members where group_id = ${g.id} and user_id <> ${caller.userId} order by joined_at limit 1`;
        if (next) {
          await tx`update catch.groups set owner_id = ${next.user_id} where id = ${g.id}`;
          await tx`update catch.group_members set role = 'owner' where group_id = ${g.id} and user_id = ${next.user_id}`;
          await tx`update catch.group_invites set invited_by = ${next.user_id} where group_id = ${g.id}`;
        } else {
          await tx`delete from catch.group_invites where group_id = ${g.id}`;
          await tx`delete from catch.group_shares where group_id = ${g.id}`;
          await tx`delete from catch.group_members where group_id = ${g.id}`;
          await tx`delete from catch.groups where id = ${g.id}`;
        }
      }
      await tx`delete from catch.group_shares where shared_by = ${caller.userId}`;
      await tx`delete from catch.group_invites where invited_by = ${caller.userId}`;
      // Screenshots someone else also sent pass to them; the rest go, with their images.
      const caps = await tx`select id, image_path from catch.captures where owner_id = ${caller.userId}`;
      for (const c of caps) {
        const [other] = await tx`select user_id from catch.capture_senders where capture_id = ${c.id} and user_id <> ${caller.userId} limit 1`;
        if (other) await tx`update catch.captures set owner_id = ${other.user_id} where id = ${c.id}`;
        else { if (c.image_path) images.push(c.image_path); await tx`delete from catch.captures where id = ${c.id}`; }
      }
    });
    for (let i = 0; i < images.length; i += 100) await admin.storage.from('catches').remove(images.slice(i, i + 100));
    // Members, lists, homes, keys and the rest go with the sign-in (on delete cascade).
    const { error } = await admin.auth.admin.deleteUser(caller.userId);
    if (error) throw new HttpError(500, `couldn't delete the sign-in: ${error.message}`);
    console.log(`me/delete: account deleted, ${images.length} images removed`);
    return { ok: true };
  }

  // POST /captures/:id/retry  — read something again that Q couldn't read.  POST /captures/:id/remove  — take it away.
  // Only whoever sent it, and only once Q has given up on it (error, or nothing found).
  if (req.method === 'POST' && path[0] === 'captures' && UUID.test(path[1] ?? '') && (path[2] === 'retry' || path[2] === 'remove')) {
    write();
    const [c] = await sql`select id, status, image_path, owner_id = ${caller.userId} as mine from catch.captures where id = ${path[1]}
      and (owner_id = ${caller.userId} or id in (select capture_id from catch.capture_senders where user_id = ${caller.userId}))`;
    if (!c) throw new HttpError(404, 'not found');
    // Someone else sent the same screenshot first: it's theirs, so Remove only takes it out of my list.
    if (!c.mine) {
      if (path[2] === 'retry') throw new HttpError(404, 'not found');
      await sql`delete from catch.capture_senders where capture_id = ${c.id} and user_id = ${caller.userId}`;
      return { ok: true };
    }
    if (c.status !== 'error' && c.status !== 'no_items') throw new HttpError(409, 'Q is still reading this');
    if (path[2] === 'retry') {
      if (c.status !== 'error') throw new HttpError(409, 'Q read this and found nothing to keep');
      await sql`update catch.captures set status = 'new', processed_at = null, error = null where id = ${c.id}`;
      return { ok: true };
    }
    await sql`delete from catch.captures where id = ${c.id}`;
    if (c.image_path) await admin.storage.from('catches').remove([c.image_path]);
    return { ok: true };
  }

  // GET /pile?tab=&status=&tag=   and   GET /search?q=
  if (req.method === 'GET' && (path[0] === 'pile' || path[0] === 'search')) {
    const tab = url.searchParams.get('tab');
    const rows = await visibleItems(caller.userId, {
      status: path[0] === 'pile' ? url.searchParams.get('status') ?? 'to_do' : null,
      tag: url.searchParams.get('tag'),
      q: path[0] === 'search' ? url.searchParams.get('q') ?? '' : null,
    });
    let items = await decorate(caller.userId, rows as never);
    if (tab) items = items.filter((i) => i.tab === tab);
    const counts = Object.fromEntries(TABS.map((t) => [t, items.filter((i) => i.tab === t).length]));
    const trips = tab === 'travel'
      ? clusterTrips(items.filter((i) => i.travel === 'road_trip' || (i.travel === 'far_away' && (i as Record<string, unknown>).kind === 'place')) as never[])
          .map((group: { id: string }[]) => group.map((i) => i.id))
      : undefined;
    return { items, counts, trips };
  }

  // GET /items/:id
  if (req.method === 'GET' && path[0] === 'items' && path[1] && !path[2]) {
    const rows = await visibleItems(caller.userId, { id: path[1] });
    if (rows.length === 0) throw new HttpError(404, 'not found');
    const [item] = await decorate(caller.userId, rows as never);
    const sightings = await sql`
      select s.id, s.title_seen, s.creator_seen, s.evidence, s.confidence, s.status,
             c.ig_handle, c.ig_post_url, c.captured_at, c.image_path
      from catch.sightings s join catch.captures c on c.id = s.capture_id
      where s.entity_id = ${path[1]} order by c.captured_at desc`;
    const urls = await signImages(sightings.map((s) => s.image_path));
    return {
      item,
      sightings: sightings.map(({ image_path, ...s }) => ({ ...s, image_url: image_path ? urls.get(image_path) ?? null : null })),
    };
  }

  // POST /items/:id/status {status}
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'status') {
    write();
    if (!STATUSES.includes(body.status)) throw new HttpError(400, `status must be one of ${STATUSES.join(', ')}`);
    const [it] = await visibleItems(caller.userId, { id: path[1] });
    if (!it) throw new HttpError(404, 'not found');
    // Status is your own: anyone can mark something done, or skip it off their own lists.
    await sql`
      insert into catch.user_items (user_id, entity_id, list_status, done_at)
      values (${caller.userId}, ${path[1]}, ${body.status}, ${body.status === 'done' ? new Date() : null})
      on conflict (user_id, entity_id) do update set list_status = excluded.list_status, done_at = excluded.done_at`;
    return { ok: true };
  }

  // POST /items/:id/delete  — only whoever added it. Takes it off their lists and withdraws their group shares,
  // so it leaves everyone else's lists too (unless they saved it to their own pile). Restore sets it back to To do.
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'delete') {
    write();
    const [it] = await visibleItems(caller.userId, { id: path[1] });
    if (!it) throw new HttpError(404, 'not found');
    if (!it.added_by_me) throw new HttpError(403, 'only the person who added this can delete it; you can skip it');
    await sql.begin(async (tx) => {
      await tx`
        insert into catch.user_items (user_id, entity_id, list_status, done_at, private) values (${caller.userId}, ${path[1]}, 'dismissed', null, true)
        on conflict (user_id, entity_id) do update set list_status = 'dismissed', done_at = null, private = true`;
      await tx`delete from catch.group_shares where entity_id = ${path[1]} and shared_by = ${caller.userId}`;
    });
    return { ok: true };
  }

  // POST /items/:id/location {lat, lng}  — a position the app found for an item's address, kept only if it has none yet.
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'location') {
    write();
    const point = sentPoint(body);
    if (!point) throw new HttpError(400, 'lat and lng are required');
    await assertVisible(caller.userId, path[1]);
    const rows = await sql`
      update catch.entities set lat = ${point.lat}, lng = ${point.lng}, geocoded_by = 'browser', geocoded_at = now()
      where id = ${path[1]} and lat is null and address is not null returning id`;
    return { ok: true, saved: rows.length > 0 };
  }

  // POST /items/:id/library {category?}  — move it to the Design Library (library owners only). Takes it off your lists at once;
  // the Mac mini's library step files it. POST /items/:id/library/undo takes it back while it's still waiting.
  if (req.method === 'POST' && path[0] === 'items' && UUID.test(path[1] ?? '') && path[2] === 'library') {
    write();
    if (!adminIds().has(caller.userId)) throw new HttpError(403, 'only the Design Library owner can move things there');
    const [it] = await visibleItems(caller.userId, { id: path[1] });
    if (!it) throw new HttpError(404, 'not found');
    const lib = (it.library ?? null) as { status?: string } | null;
    if (path[3] === 'undo') {
      if (lib?.status !== 'queued' && lib?.status !== 'suggested') throw new HttpError(409, 'it is already in the Design Library');
      await sql`update catch.entities set details = details - 'library', updated_at = now() where id = ${path[1]}`;
      return { ok: true };
    }
    if (path[3]) throw new HttpError(404, 'no such route');
    if (it.in_library || lib?.status === 'done') throw new HttpError(409, 'it is already in the Design Library');
    if (!it.image_path) throw new HttpError(400, 'only things with an image can go to the Design Library');
    const category = body.category == null ? guessCategory(it.kind as string, it.subtype as string | null) : body.category;
    if (!isCategory(category)) throw new HttpError(400, `category must be one of ${LIBRARY_CATEGORIES.join(', ')}`);
    const entry = { status: 'queued', category, by: caller.userId, at: new Date().toISOString(), via: 'button', tags: cleanTags(body.tags) };
    await sql`update catch.entities set details = coalesce(details, '{}'::jsonb) || jsonb_build_object('library', ${sql.json(entry)}::jsonb),
              updated_at = now() where id = ${path[1]}`;
    return { ok: true, library: entry };
  }

  // POST /items/:id/kind {kind, subtype?}  — correct a wrong category, and optionally its type (what kind of place).
  // subtype left out keeps the type; null clears it. The category belongs to the shared item, so everyone who has it sees the change.
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'kind') {
    write();
    if (!KINDS.includes(body.kind)) throw new HttpError(400, `kind must be one of ${KINDS.join(', ')}`);
    const hasType = 'subtype' in body;
    if (hasType && body.subtype !== null && (typeof body.subtype !== 'string' || !/^[a-z][a-z_]{0,39}$/.test(body.subtype))) {
      throw new HttpError(400, 'subtype must be a short snake_case word or null');
    }
    await assertVisible(caller.userId, path[1]);
    if (hasType) await sql`update catch.entities set kind = ${body.kind}, subtype = ${body.subtype}, updated_at = now() where id = ${path[1]}`;
    else await sql`update catch.entities set kind = ${body.kind}, updated_at = now() where id = ${path[1]}`;
    return { ok: true, kind: body.kind, ...(hasType ? { subtype: body.subtype } : {}) };
  }

  // POST /items/:id/tags {tags: string[]}
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'tags') {
    write();
    const tags = Array.isArray(body.tags)
      ? [...new Set(body.tags.map((t: unknown) => String(t).trim().toLowerCase()).filter((t: string) => t && t.length <= 40))].slice(0, 30)
      : null;
    if (!tags) throw new HttpError(400, 'tags must be an array of strings');
    await assertVisible(caller.userId, path[1]);
    await sql`
      insert into catch.user_items (user_id, entity_id, tags) values (${caller.userId}, ${path[1]}, ${sql.array(tags as string[])})
      on conflict (user_id, entity_id) do update set tags = excluded.tags`;
    return { ok: true, tags };
  }

  // POST /items/:id/share {group_id, note?}  — share an item you can see with a group you belong to
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'share') {
    write();
    const groupId = String(body.group_id ?? '');
    if (!UUID.test(groupId)) throw new HttpError(400, 'group_id is required');
    const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 1000) : null;
    const [gm] = await sql`select 1 from catch.group_members where group_id = ${groupId} and user_id = ${caller.userId}`;
    if (!gm) throw new HttpError(404, 'group not found');
    await assertVisible(caller.userId, path[1]);
    await sql`
      insert into catch.group_shares (group_id, entity_id, shared_by, note) values (${groupId}, ${path[1]}, ${caller.userId}, ${note})
      on conflict (group_id, entity_id, shared_by) do update set note = coalesce(excluded.note, catch.group_shares.note)`;
    await sql`update catch.user_items set private = false where user_id = ${caller.userId} and entity_id = ${path[1]}`;
    return { ok: true };
  }

  // POST /items/:id/unshare {group_id}  — take back your own share and keep the item private
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'unshare') {
    write();
    const groupId = String(body.group_id ?? '');
    if (!UUID.test(groupId)) throw new HttpError(400, 'group_id is required');
    await sql`delete from catch.group_shares where group_id = ${groupId} and entity_id = ${path[1]} and shared_by = ${caller.userId}`;
    // Remember the opt-out, so a later sighting of the same thing doesn't share it again.
    await sql`update catch.user_items set private = true where user_id = ${caller.userId} and entity_id = ${path[1]}`;
    return { ok: true };
  }

  // GET /groups  — my groups, who is in them, and (for owners) who is invited but hasn't signed in yet
  if (req.method === 'GET' && path[0] === 'groups' && !path[1]) {
    const groups = await sql`
      select g.id, g.name, me.role,
             (select json_agg(json_build_object('user_id', gm.user_id, 'name', coalesce(m.display_name, 'someone'), 'role', gm.role, 'me', gm.user_id = ${caller.userId}) order by gm.joined_at)
                from catch.group_members gm left join catch.members m on m.user_id = gm.user_id where gm.group_id = g.id) as members,
             case when me.role = 'owner' then
               (select coalesce(json_agg(i.email order by i.created_at), '[]') from catch.group_invites i where i.group_id = g.id and i.accepted_at is null)
             end as invited,
             (select count(*)::int from catch.group_shares gs where gs.group_id = g.id) as shared
      from catch.groups g join catch.group_members me on me.group_id = g.id and me.user_id = ${caller.userId}
      order by g.created_at`;
    return { groups };
  }

  // Managing groups. Anyone can make a group; only its owner invites or removes people.
  // POST /groups {name}   POST /groups/:id/invite {email}   POST /groups/:id/uninvite {email}
  // POST /groups/:id/remove {user_id}   POST /groups/:id/leave
  if (req.method === 'POST' && path[0] === 'groups') {
    write();
    if (!path[1]) {
      const name = String(body.name ?? '').trim().slice(0, 60);
      if (!name) throw new HttpError(400, 'name is required');
      const group = await sql.begin(async (tx) => {
        const [g] = await tx`insert into catch.groups (name, owner_id) values (${name}, ${caller.userId}) returning id, name`;
        await tx`insert into catch.group_members (group_id, user_id, role) values (${g.id}, ${caller.userId}, 'owner')`;
        return g;
      });
      return { group };
    }
    if (!UUID.test(path[1])) throw new HttpError(404, 'group not found');
    const [me] = await sql`select role from catch.group_members where group_id = ${path[1]} and user_id = ${caller.userId}`;
    if (!me) throw new HttpError(404, 'group not found');
    const ownerOnly = () => { if (me.role !== 'owner') throw new HttpError(403, 'only the group owner can do this'); };

    if (path[2] === 'invite') {
      ownerOnly();
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!EMAIL.test(email)) throw new HttpError(400, 'that doesn\'t look like an email address');
      // Already on Q: add them straight away. Otherwise they join when they first sign in with this email.
      const [existing] = await sql`
        select m.user_id from catch.members m join auth.users u on u.id = m.user_id where lower(u.email) = ${email}`;
      if (existing) {
        await sql`insert into catch.group_members (group_id, user_id) values (${path[1]}, ${existing.user_id}) on conflict do nothing`;
        return { status: 'added' };
      }
      await sql`
        insert into catch.group_invites (group_id, email, invited_by) values (${path[1]}, ${email}, ${caller.userId})
        on conflict (group_id, email) do update set accepted_at = null`;
      return { status: 'invited' };
    }
    if (path[2] === 'uninvite') {
      ownerOnly();
      await sql`delete from catch.group_invites where group_id = ${path[1]} and lower(email) = ${String(body.email ?? '').trim().toLowerCase()} and accepted_at is null`;
      return { ok: true };
    }
    if (path[2] === 'remove' || path[2] === 'leave') {
      const userId = path[2] === 'leave' ? caller.userId : String(body.user_id ?? '');
      if (path[2] === 'remove') ownerOnly();
      if (!UUID.test(userId)) throw new HttpError(400, 'user_id is required');
      const [target] = await sql`select role from catch.group_members where group_id = ${path[1]} and user_id = ${userId}`;
      if (!target) return { ok: true };
      if (target.role === 'owner') throw new HttpError(400, 'the owner can\'t leave or be removed');
      // Their shares leave with them, and their catches stop going to this group.
      // Someone removed by the owner gets a notice in Shared Qs, saying how many things they'll no longer see.
      await sql.begin(async (tx) => {
        if (path[2] === 'remove') {
          await tx`
            insert into catch.group_events (user_id, kind, group_name, actor_name, things)
            select ${userId}, 'removed', g.name, (select coalesce(first_name, display_name) from catch.members where user_id = ${caller.userId}),
                   (select count(distinct entity_id)::int from catch.group_shares where group_id = g.id and shared_by <> ${userId})
            from catch.groups g where g.id = ${path[1]}`;
        }
        await tx`delete from catch.group_shares where group_id = ${path[1]} and shared_by = ${userId}`;
        await tx`delete from catch.group_members where group_id = ${path[1]} and user_id = ${userId}`;
        await tx`update catch.members set share_group_id = null where user_id = ${userId} and share_group_id = ${path[1]}`;
      });
      return { ok: true };
    }
  }

  // POST /items/:id/save  (a group-shared item into your own pile)
  if (req.method === 'POST' && path[0] === 'items' && path[2] === 'save') {
    write();
    await assertVisible(caller.userId, path[1]);
    await sql`insert into catch.user_items (user_id, entity_id) values (${caller.userId}, ${path[1]}) on conflict do nothing`;
    return { ok: true };
  }

  // Invite friends (admins only). GET /admin/invites  POST /admin/invites {email, name?, note?, group_id?}
  // POST /admin/invites/:id/resend   POST /admin/invites/:id/cancel   POST /admin/requests/:id/dismiss
  if (path[0] === 'admin') {
    sessionOnly();
    if (!adminIds().has(caller.userId)) throw new HttpError(404, 'no such route');
    return await adminRoute(req, caller, path, body);
  }

  // POST /homes {label, address, lat?, lng?, matched?}  — the app sends coordinates; otherwise we try geocoding here
  if (req.method === 'POST' && path[0] === 'homes' && !path[1]) {
    write();
    const label = String(body.label ?? '').trim().slice(0, 60);
    const address = String(body.address ?? '').trim();
    if (!label || !address) throw new HttpError(400, 'label and address are required');
    let point = sentPoint(body);
    if (!point) for (const q of geocodeQueries(address)) { point = (await lookup(q)).hit; if (point) break; }
    if (!point) throw new HttpError(422, `couldn't find "${address}"`);
    const [home] = await sql`
      insert into catch.homes (user_id, label, lat, lng) values (${caller.userId}, ${label}, ${point.lat}, ${point.lng})
      returning id, label, lat, lng`;
    return { home, matched: typeof body.matched === 'string' ? body.matched.slice(0, 200) : address };
  }

  // POST /homes/:id/delete
  if (req.method === 'POST' && path[0] === 'homes' && path[2] === 'delete') {
    write();
    await sql`delete from catch.homes where id = ${path[1]} and user_id = ${caller.userId}`;
    return { ok: true };
  }

  throw new HttpError(404, 'no such route');
}

// The Invite friends page. Admins are listed in Q_ADMIN_USER_IDS.
// deno-lint-ignore no-explicit-any
async function adminRoute(req: Request, caller: Caller, path: string[], body: any): Promise<unknown> {
  const origin = ORIGINS[0];
  const [me] = await sql`select coalesce(first_name, display_name) as name from catch.members where user_id = ${caller.userId}`;
  const from = me?.name || 'A friend';
  // deno-lint-ignore no-explicit-any
  // The key is made either way. If Postmark turns the email down, say why so the page can offer the link instead.
  const mail = async (inv: any): Promise<{ sent: boolean; send_error?: string }> => {
    try {
      return { sent: await sendInvite(inv.email, caller.email, inviteEmail({ from, to: inv.email, name: inv.name, note: inv.note, key: inv.key, link: inviteLink(origin, inv.key), expires: new Date(inv.expires_at) })) };
    } catch (e) {
      const why = String((e as Error).message ?? e);
      console.error(`admin/invites: send failed: ${why}`);
      return { sent: false, send_error: /pending approval/i.test(why)
        ? `Postmark can only send to selflux.com addresses until your Postmark account is approved.`
        : `The email didn't go out (${why.replace(/^couldn't send the email \((.*)\)$/, '$1')}).` };
    }
  };
  const shape = (i: Record<string, unknown>) => ({ ...i, key: showKey(String(i.key)), link: inviteLink(origin, String(i.key)) });

  if (req.method === 'GET' && path[1] === 'invites') {
    const invites = await sql`
      select i.id, i.key, i.email, i.name, i.note, i.created_at, i.expires_at, i.sent_at, i.used_at, i.revoked_at,
             g.name as group_name, coalesce(m.first_name, m.display_name) as used_by_name
      from catch.access_invites i
      left join catch.groups g on g.id = i.group_id
      left join catch.members m on m.user_id = i.used_by
      where i.invited_by = ${caller.userId} and i.revoked_at is null
      order by i.created_at desc limit 200`;
    const requests = await sql`select id, email, created_at from catch.access_requests where handled_at is null order by created_at desc limit 100`;
    const groups = await sql`select g.id, g.name from catch.groups g join catch.group_members gm on gm.group_id = g.id
                             where gm.user_id = ${caller.userId} and gm.role = 'owner' order by g.created_at`;
    return { invites: invites.map(shape), requests, groups, email_ready: !!(Deno.env.get('Q_POSTMARK_TOKEN') && Deno.env.get('Q_INVITE_FROM')) };
  }
  if (req.method !== 'POST') throw new HttpError(404, 'no such route');

  if (path[1] === 'invites' && !path[2]) {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!EMAIL.test(email)) throw new HttpError(400, 'that doesn\'t look like an email address');
    const name = String(body.name ?? '').trim().slice(0, 60) || null;
    const note = String(body.note ?? '').trim().slice(0, 280) || null;
    const groupId = UUID.test(String(body.group_id ?? '')) ? String(body.group_id) : null;
    if (groupId) {
      const [own] = await sql`select 1 from catch.group_members where group_id = ${groupId} and user_id = ${caller.userId} and role = 'owner'`;
      if (!own) throw new HttpError(400, 'you can only add people to shared Qs you own');
    }
    const [existing] = await sql`select 1 from catch.members m join auth.users u on u.id = m.user_id where lower(u.email) = ${email}`;
    if (existing) throw new HttpError(409, `${email} already has a Q`);
    const [inv] = await sql`
      insert into catch.access_invites (key, email, name, note, group_id, invited_by, expires_at)
      values (${newKey()}, ${email}, ${name}, ${note}, ${groupId}, ${caller.userId}, now() + make_interval(days => ${INVITE_DAYS}))
      returning id, key, email, name, note, expires_at`;
    await sql`update catch.access_requests set handled_at = now() where lower(email) = ${email} and handled_at is null`;
    const r = await mail(inv);
    if (r.sent) await sql`update catch.access_invites set sent_at = now() where id = ${inv.id}`;
    return { invite: shape(inv), ...r };
  }

  if (path[1] === 'invites' && UUID.test(path[2] ?? '')) {
    const [inv] = await sql`select id, key, email, name, note, used_at from catch.access_invites
                            where id = ${path[2]} and invited_by = ${caller.userId} and revoked_at is null`;
    if (!inv) throw new HttpError(404, 'invite not found');
    if (path[3] === 'cancel') {
      await sql`update catch.access_invites set revoked_at = now() where id = ${inv.id}`;
      return { ok: true };
    }
    if (path[3] === 'resend') {
      if (inv.used_at) throw new HttpError(400, 'that invite has been used');
      // Resending gives the key another 30 days.
      const [fresh] = await sql`update catch.access_invites set expires_at = now() + make_interval(days => ${INVITE_DAYS})
                                where id = ${inv.id} returning id, key, email, name, note, expires_at`;
      const r = await mail(fresh);
      if (r.sent) await sql`update catch.access_invites set sent_at = now() where id = ${inv.id}`;
      return { invite: shape(fresh), ...r };
    }
  }

  if (path[1] === 'requests' && UUID.test(path[2] ?? '') && path[3] === 'dismiss') {
    await sql`update catch.access_requests set handled_at = now() where id = ${path[2]}`;
    return { ok: true };
  }
  throw new HttpError(404, 'no such route');
}

// Before sign-in. GET /invite-key?key=  says whether a key is good and who sent it, for the invite page.
// POST /access-request {email}  is Request access on the sign-in page.
async function publicRoute(req: Request, path: string[], url: URL): Promise<unknown | null> {
  if (req.method === 'GET' && path[0] === 'invite-key') {
    const key = normalizeKey(url.searchParams.get('key') ?? '');
    if (!key) return { status: 'unknown' };
    const [i] = await sql`
      select i.used_at, i.revoked_at, i.expires_at < now() as ended, coalesce(m.first_name, m.display_name) as from_name
      from catch.access_invites i left join catch.members m on m.user_id = i.invited_by where i.key = ${key}`;
    if (!i || i.revoked_at) return { status: 'unknown' };
    return { status: i.used_at ? 'used' : i.ended ? 'ended' : 'ok', from: i.from_name ?? null };
  }
  if (req.method === 'POST' && path[0] === 'access-request') {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 200);
    if (!EMAIL.test(email)) throw new HttpError(400, 'that doesn\'t look like an email address');
    // A cap on waiting requests keeps a flood from filling the table; one row per address.
    const [{ n }] = await sql`select count(*)::int as n from catch.access_requests where handled_at is null`;
    if (n >= 200) throw new HttpError(429, 'Too many requests right now. Try again later.');
    await sql`insert into catch.access_requests (email) values (${email}) on conflict (email) do nothing`;
    return { ok: true };
  }
  return null;
}

// POST /inbound/postmark  — Postmark's inbound webhook, protected by basic auth with Q_INBOUND_SECRET.
// Always answers 200 once authenticated, so Postmark doesn't retry mail we chose to ignore.
async function inboundEmail(req: Request): Promise<Response> {
  const secret = Deno.env.get('Q_INBOUND_SECRET') ?? '';
  const given = atob((req.headers.get('authorization') ?? '').replace(/^Basic\s+/i, '') || '').split(':').slice(1).join(':');
  if (!secret || given.length !== secret.length || !timingSafeEqual(given, secret)) return new Response('unauthorized', { status: 401 });
  const msg = await req.json().catch(() => null);
  if (!msg) return new Response('bad json', { status: 400 });
  const from = senderEmail(msg);
  if (!from || senderLooksForged(msg)) return new Response('ignored', { status: 200 });
  // A member's sign-in email, or one of the extra addresses in catch.member_emails.
  const [member] = await sql`
    select m.user_id from catch.members m join auth.users u on u.id = m.user_id where lower(u.email) = ${from}
    union
    select user_id from catch.member_emails where email = ${from}
    limit 1`;
  if (!member) { console.log(`inbound: ignored mail from a non-member`); return new Response('ignored', { status: 200 }); }
  const results = [];
  for (const u of uploadsFromEmail(msg)) results.push((await ingest(sql, admin, member.user_id, 'email', u)).status);
  console.log(`inbound: ${results.join(', ') || 'nothing to add'}`);
  return new Response('ok', { status: 200 });
}

function timingSafeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  const url = new URL(req.url);
  // Path arrives as /q-api/<route...>
  const path = url.pathname.split('/').filter(Boolean).slice(1);
  try {
    if (req.method === 'POST' && path[0] === 'inbound' && path[1] === 'postmark') return await inboundEmail(req);
    const open = await publicRoute(req, path, url);
    if (open !== null) return json(req, open);
    const caller = await authenticate(req);
    const response = json(req, await route(req, caller, path, url));
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil?.(geocodeMissing());
    return response;
  } catch (e) {
    if (e instanceof HttpError) return json(req, { error: e.message }, e.status);
    console.error(e);
    return json(req, { error: 'internal error' }, 500);
  }
});
