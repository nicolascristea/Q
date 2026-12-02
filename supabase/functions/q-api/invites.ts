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

export const TAGLINE = 'One place to save and share things you want to do.';

export type InviteEmail = { from: string; to: string; name: string | null; note: string | null; key: string; link: string; expires: Date };

export function inviteEmail(e: InviteEmail): { subject: string; html: string; text: string } {
  const until = e.expires.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const subject = `${e.from} invited you to Q`;
  const text = [
    `${e.from} invited you to Q.`, TAGLINE,
    ...(e.note ? ['', `"${e.note}"`] : []),
    '', `Open your invite: ${e.link}`,
    '', `Or go to q.selflux.com and use this key: ${showKey(e.key)}`,
    `It works once, until ${until}. Sign in with any email you like.`,
  ].join('\n');
  // Q's sign-in colours: dark teal ground, light grey text, cyan-mist secondary, solid light-grey button.
  // Hex values, since email clients don't read CSS variables (see web/src/styles/index.css).
  const html = `<!doctype html><html><head><meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light"><link href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@300;400;500&family=Cutive+Mono&display=swap" rel="stylesheet"></head>
<body style="margin:0;background:#0a4947;font-family:'Albert Sans',Helvetica,Arial,sans-serif;color:#e6e6e6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a4947"><tr><td align="center" style="padding:48px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;text-align:center">
<tr><td align="center"><img src="https://q.selflux.com/email-logo.png" width="64" height="77" alt="Q" style="display:block;margin:0 auto"></td></tr>
<tr><td style="padding:28px 0 8px;font-weight:300;font-size:32px;line-height:1.2;color:#e6e6e6">${esc(e.from)} invited you to Q</td></tr>
<tr><td style="padding:0 0 28px;font-size:17px;line-height:1.5;color:#aaccd0">${TAGLINE.replace(" and share ", " and share<br>")}</td></tr>
${e.note ? `<tr><td style="padding:0 0 28px;font-size:17px;line-height:1.5;font-style:italic;color:#e6e6e6">\u201c${esc(e.note)}\u201d</td></tr>` : ''}
<tr><td align="center" style="padding:0 0 32px"><a href="${esc(e.link)}" style="display:block;background:#e6e6e6;color:#0a4947;text-decoration:none;font-size:18px;font-weight:500;border-radius:999px;padding:18px 24px">Open your invite</a></td></tr>
<tr><td style="padding:0 0 8px;font-size:14px;color:#aaccd0">Or go to q.selflux.com and use this key</td></tr>
<tr><td style="padding:0 0 28px;font-family:'Cutive Mono',Menlo,monospace;font-size:28px;letter-spacing:5px;color:#e6e6e6">${showKey(e.key)}</td></tr>
<tr><td style="font-size:14px;line-height:1.5;color:#aaccd0">It works once, until ${until}. Sign in with any email you like.</td></tr>
</table></td></tr></table></body></html>`;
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
