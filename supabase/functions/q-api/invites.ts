// Friend invites: access keys and the invite email. Pure helpers, plus the Postmark send.
//
// Secrets: Q_ADMIN_USER_IDS (comma-separated auth user ids who see the Invite friends page),
//          Q_POSTMARK_TOKEN (Postmark server token for outbound mail; without it, invites are made but not emailed),
//          Q_INVITE_FROM (sender, e.g. "Q <invites@selflux.com>", a confirmed Postmark sender signature).

// No 0/O, 1/I/L, so a key read aloud or typed from a screenshot comes out right.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const KEY_LENGTH = 8;
export const INVITE_DAYS = 30;

export function newKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_LENGTH));
  // 256 % 31 leaves a tiny bias; fine for an 8-character invite key (31^8 ≈ 8.5e11).
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

// What people type: any case, with or without the dash or spaces.
export function normalizeKey(input: string): string | null {
  const k = input.toUpperCase().replace(/[^0-9A-Z]/g, '');
  return k.length === KEY_LENGTH && [...k].every((c) => ALPHABET.includes(c)) ? k : null;
}

export function showKey(key: string): string {
  return `${key.slice(0, 4)}-${key.slice(4)}`;
}

export function inviteLink(origin: string, key: string): string {
  return `${origin}/invite/?key=${showKey(key)}`;
}

export function adminIds(): Set<string> {
  return new Set((Deno.env.get('Q_ADMIN_USER_IDS') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export type InviteEmail = { from: string; to: string; name: string | null; note: string | null; key: string; link: string; expires: Date };

export function inviteEmail(e: InviteEmail): { subject: string; html: string; text: string } {
  const until = e.expires.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const hi = e.name ? `Hi ${e.name},` : 'Hi,';
  const subject = `${e.from} invited you to Q`;
  const text = [
    hi, '',
    `${e.from} invited you to Q, your queue of things to read, watch, listen to and visit.`,
    ...(e.note ? ['', `"${e.note}"`] : []),
    '', `Open your invite: ${e.link}`,
    '', `Or go to q.selflux.com and use this key: ${showKey(e.key)}`,
    `It works once, until ${until}. Sign in with any email you like.`,
  ].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#f3f3f1;font-family:'Albert Sans',Helvetica,Arial,sans-serif;color:#1b1b1b">
<div style="max-width:480px;margin:0 auto;padding:32px 16px">
<div style="background:#fff;border-radius:24px;padding:32px">
<img src="https://q.selflux.com/icon-192.png" width="56" height="56" alt="Q" style="display:block;border-radius:14px">
<h1 style="font-weight:300;font-size:30px;line-height:1.2;margin:24px 0 16px">${esc(e.from)} invited you to Q</h1>
<p style="margin:0 0 16px">${esc(hi)}</p>
${e.note ? `<p style="margin:0 0 16px;padding-left:14px;border-left:2px solid #ccc;font-style:italic;color:#444">${esc(e.note)}</p>` : ''}
<p style="margin:0 0 24px">Q is your queue of things to read, watch, listen to and visit. Screenshot something, and Q files it for you.</p>
<a href="${esc(e.link)}" style="display:block;text-align:center;background:#1b1b1b;color:#fff;text-decoration:none;font-size:18px;font-weight:500;border-radius:999px;padding:16px">Open your invite</a>
<p style="margin:24px 0 8px;font-size:14px;color:#555">Or go to q.selflux.com and use this key:</p>
<p style="margin:0 0 16px;text-align:center;font-family:'Cutive Mono',Menlo,monospace;font-size:26px;letter-spacing:4px">${showKey(e.key)}</p>
<p style="margin:0;font-size:14px;color:#555">The key works once, until ${until}. Sign in with any email you like.</p>
</div></div></body></html>`;
  return { subject, html, text };
}

// Sends through Postmark. Returns false (and sends nothing) when Q has no outbound token yet.
export async function sendInvite(to: string, replyTo: string | null, msg: { subject: string; html: string; text: string }): Promise<boolean> {
  const token = Deno.env.get('Q_POSTMARK_TOKEN');
  const from = Deno.env.get('Q_INVITE_FROM');
  if (!token || !from) return false;
  const res = await fetch('https://api.postmarkapp.com/email', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json', 'x-postmark-server-token': token },
    body: JSON.stringify({
      From: from, To: to, ...(replyTo ? { ReplyTo: replyTo } : {}), Subject: msg.subject,
      HtmlBody: msg.html, TextBody: msg.text, MessageStream: 'outbound', Tag: 'invite',
    }),
  });
  if (!res.ok) throw new Error(`couldn't send the email (${(await res.json().catch(() => ({}))).Message ?? res.status})`);
  return true;
}
