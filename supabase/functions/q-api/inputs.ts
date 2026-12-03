// Ways in for everyone, not just Nick's iCloud folder: the Add screen, the home-screen share target,
// the iPhone "Add to your Q" Shortcut (personal token) and email-in all end up here.
// Each upload becomes a queued capture (status 'new') owned by the sender. The Mac mini run reads queued
// captures and extracts items on Nick's Claude plan, so non-owners have a daily cap (members.daily_upload_cap).
// A backlog (old screenshots, sent in bulk when someone joins) is stored with source 'export'. It doesn't count
// toward the daily cap; instead each capped person may send BACKLOG_LIMIT once. The Mac mini reads live shares first.

import type postgres from 'npm:postgres@3.4.5';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.49.4';

export const MAX_BYTES = 10 * 1024 * 1024;
export const BACKLOG_LIMIT = 500;
export type Source = 'web' | 'shortcut' | 'email' | 'export';
const SIGNED_URL_SECONDS = 7 * 24 * 60 * 60; // the daily run must pick it up within a week
export const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif',
};

export type Upload = { bytes?: Uint8Array; type?: string; url?: string | null; note?: string | null };
export type IngestResult = { status: 'queued' | 'already_caught' | 'over_cap' | 'rejected'; capture_id?: string; error?: string };

// First https link in any of the strings (Android shares Instagram posts as text with the link inside).
export function firstLink(...parts: (string | null | undefined)[]): string | null {
  for (const p of parts) {
    const m = (p ?? '').match(/https?:\/\/[^\s<>"']+/);
    if (m) return m[0].replace(/[),.]+$/, '');
  }
  return null;
}

export function isInstagram(url: string | null): boolean {
  return !!url && /^https:\/\/(www\.)?instagram\.com\//.test(url);
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// How many more captures this person may send today (null = no cap).
export async function remainingToday(sql: postgres.Sql, userId: string): Promise<number | null> {
  const [m] = await sql`select daily_upload_cap from catch.members where user_id = ${userId}`;
  const cap = m?.daily_upload_cap as number | null | undefined;
  if (cap == null) return null;
  const [c] = await sql`
    select (select count(*) from catch.captures where owner_id = ${userId} and source <> 'export' and captured_at > now() - interval '1 day')
         + (select count(*) from catch.capture_senders where user_id = ${userId} and sent_at > now() - interval '1 day') as n`;
  return Math.max(0, cap - Number(c.n));
}

// How many more backlog screenshots this person may send (null = no limit, for the owner).
export async function backlogLeft(sql: postgres.Sql, userId: string): Promise<number | null> {
  const [m] = await sql`select daily_upload_cap from catch.members where user_id = ${userId}`;
  if (m?.daily_upload_cap == null) return null;
  const [c] = await sql`select count(*)::int as n from catch.captures where owner_id = ${userId} and source = 'export'`;
  return Math.max(0, BACKLOG_LIMIT - c.n);
}

export async function ingest(
  sql: postgres.Sql, admin: SupabaseClient, userId: string, source: Source, u: Upload,
): Promise<IngestResult> {
  if (source === 'export') {
    if (!u.bytes) return { status: 'rejected', error: 'Backlogs are screenshots only.' };
    const left = await backlogLeft(sql, userId);
    if (left !== null && left <= 0) return { status: 'over_cap', error: `You've sent your ${BACKLOG_LIMIT} backlog screenshots.` };
  } else {
    const left = await remainingToday(sql, userId);
    if (left !== null && left <= 0) return { status: 'over_cap', error: "You've reached today's limit. Try again tomorrow." };
  }

  const url = u.url ? u.url.slice(0, 1000) : null;
  const note = [u.note?.trim(), url && !isInstagram(url) ? url : null].filter(Boolean).join('\n').slice(0, 1000) || null;
  const igUrl = isInstagram(url) ? url : null;

  if (!u.bytes) {
    if (!url && !note) return { status: 'rejected', error: 'Add a screenshot or a link.' };
    const [row] = await sql`
      insert into catch.captures (source, owner_id, ig_post_url, note, status)
      values (${source}, ${userId}, ${igUrl}, ${note}, 'new') returning id`;
    return { status: 'queued', capture_id: row.id };
  }

  const ext = IMAGE_TYPES[u.type ?? ''];
  if (!ext) return { status: 'rejected', error: 'images only (jpeg, png, webp or heic)' };
  if (u.bytes.byteLength > MAX_BYTES) return { status: 'rejected', error: 'image is over 10 MB' };

  const sha = await sha256Hex(u.bytes);
  const [existing] = await sql`select id, owner_id from catch.captures where image_sha256 = ${sha}`;
  if (existing) {
    // Someone already sent this screenshot. Record this sender, and give them whatever it already found.
    if (existing.owner_id !== userId) {
      await sql`insert into catch.capture_senders (capture_id, user_id) values (${existing.id}, ${userId}) on conflict do nothing`;
      await sql`
        insert into catch.user_items (user_id, entity_id)
        select ${userId}, entity_id from catch.sightings where capture_id = ${existing.id} and entity_id is not null
        on conflict (user_id, entity_id) do nothing`;
      // ...and share those with their default group, as sighting_to_pile does for new sightings.
      await sql`
        insert into catch.group_shares (group_id, entity_id, shared_by)
        select m.share_group_id, ui.entity_id, m.user_id
        from catch.members m
        join catch.group_members gm on gm.group_id = m.share_group_id and gm.user_id = m.user_id
        join catch.user_items ui on ui.user_id = m.user_id and not ui.private
        where m.user_id = ${userId}
          and ui.entity_id in (select entity_id from catch.sightings where capture_id = ${existing.id} and entity_id is not null)
        on conflict (group_id, entity_id, shared_by) do nothing`;
    }
    return { status: 'already_caught', capture_id: existing.id };
  }

  const now = new Date();
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${sha}.${ext}`;
  const up = await admin.storage.from('catches').upload(path, u.bytes, { contentType: u.type, upsert: false });
  if (up.error && !String(up.error.message).toLowerCase().includes('exists')) throw new Error(`storage: ${up.error.message}`);

  // The Mac mini run has no service-role key, so it downloads queued images through this signed URL (7 days).
  const signed = await admin.storage.from('catches').createSignedUrl(path, SIGNED_URL_SECONDS);
  if (signed.error) throw new Error(`sign: ${signed.error.message}`);
  const expires = new Date(Date.now() + SIGNED_URL_SECONDS * 1000);

  const [row] = await sql`
    insert into catch.captures (source, owner_id, image_path, image_sha256, signed_url, signed_url_expires_at, ig_post_url, note, status)
    values (${source}, ${userId}, ${path}, ${sha}, ${signed.data.signedUrl}, ${expires}, ${igUrl}, ${note}, 'new')
    on conflict (image_sha256) do nothing
    returning id`;
  if (!row) return { status: 'already_caught' };
  return { status: 'queued', capture_id: row.id };
}

// Reads a multipart form (Add screen, share target, Shortcut) into uploads: one per image, or one link-only upload.
export async function uploadsFromForm(form: FormData): Promise<Upload[]> {
  const str = (k: string) => { const v = form.get(k); return typeof v === 'string' ? v : null; };
  const url = firstLink(str('url'), str('text'), str('title'));
  const text = str('text');
  // Keep only real images. The older Send to Q Shortcut sends whatever was shared as a file too, so a shared web page
  // arrives as HTML alongside its link in `text`; dropping it turns the share into a link-only capture.
  const images: Upload[] = [];
  for (const f of form.getAll('file')) {
    if (!(f instanceof File) || f.size === 0 || images.length >= 20) continue;
    const bytes = new Uint8Array(await f.arrayBuffer());
    const type = imageType(bytes) ?? (IMAGE_TYPES[f.type] ? f.type : null);
    if (type) images.push({ bytes, type, url, note: null });
  }
  // Shared text only becomes a note for link-only shares; with images it is usually a file name.
  const note = str('note') ?? (images.length === 0 && text && text.trim() !== url ? text : null);
  if (images.length === 0) return [{ url, note }];
  return images.map((i) => ({ ...i, note }));
}

// Works out an image's type from its first bytes, since shared files often come labelled wrongly or not at all.
export function imageType(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12);
    if (['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx'].includes(brand)) return 'image/heic';
    if (['mif1', 'msf1'].includes(brand)) return 'image/heif';
  }
  return null;
}

// Email-in via Postmark inbound: people email or forward screenshots and links to the Q address.
// The sender must be a Q member (matched on their sign-in email). Unknown senders are ignored.
type PostmarkInbound = {
  FromFull?: { Email?: string }; From?: string; Subject?: string; TextBody?: string; StrippedTextReply?: string;
  Headers?: { Name: string; Value: string }[];
  Attachments?: { Name?: string; Content?: string; ContentType?: string; ContentLength?: number }[];
};

export function senderLooksForged(msg: PostmarkInbound): boolean {
  const spf = msg.Headers?.find((h) => h.Name.toLowerCase() === 'received-spf')?.Value.toLowerCase() ?? '';
  return spf.startsWith('fail') || spf.startsWith('softfail');
}

export function uploadsFromEmail(msg: PostmarkInbound): Upload[] {
  const subject = (msg.Subject ?? '').replace(/^(fwd?|fw|re):\s*/i, '').trim();
  const body = msg.StrippedTextReply || msg.TextBody || '';
  const url = firstLink(subject, body);
  // Hashtags (#lib, #poster, #q…) route the catch; they may be in the subject or the body's first line.
  const firstLine = body.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? '';
  const bodyTags = (firstLine.match(/(?:^|\s)#[a-z][a-z0-9-]{0,30}\b/gi) ?? []).map((t) => t.trim())
    .filter((t) => !new RegExp(`(^|\\s)${t}\\b`, 'i').test(subject));
  const note = [subject && subject !== url ? subject : null, bodyTags.join(' ') || null].filter(Boolean).join(' ') || null;
  const images = (msg.Attachments ?? []).filter((a) => a.Content && IMAGE_TYPES[(a.ContentType ?? '').toLowerCase()]);
  if (images.length === 0) return url ? [{ url, note }] : [];
  return images.slice(0, 20).map((a) => ({
    bytes: Uint8Array.from(atob(a.Content!), (c) => c.charCodeAt(0)),
    type: (a.ContentType ?? '').toLowerCase(), url, note,
  }));
}

export function senderEmail(msg: PostmarkInbound): string {
  return (msg.FromFull?.Email ?? msg.From ?? '').trim().toLowerCase();
}
