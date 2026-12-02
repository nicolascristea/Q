import { useEffect, useState, type ReactNode } from 'react';
import { QMark } from './Logo';
import { copyIcon, copyText, GetShortcut } from './SendToQ';
import { inputs, type Token } from '../lib/api';
import { group, row, rule, heading, note, rowAction, useToast } from './ui';

// Help: getting things into Q from your phone comes first (shortcut, keys), then how-tos and feedback.
// Same grouped rows as Account. Keep the steps in line with what the app supports.
export const EMAIL_IN = 'add@in.selflux.com';
// Where Feedback & suggestions goes. Nick asked for this address to be shown.
const FEEDBACK = 'selflux@gmail.com';
const day = (d: string) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

function Row({ title, sub, children, first }: { title: ReactNode; sub: ReactNode; children?: ReactNode; first?: boolean }) {
  return (
    <div className={`${row} py-md ${first ? '' : rule}`}>
      <span className="flex min-w-0 flex-col gap-[2px]"><span>{title}</span><span className="text-sm text-[var(--fg-2)]">{sub}</span></span>
      {children}
    </div>
  );
}

// A round copy button that ticks for a moment once the text is on the clipboard.
function CopyButton({ text, toast }: { text: string; toast: (text: string) => void }) {
  const [done, setDone] = useState(false);
  return (
    <button onClick={() => copyText(text).then((ok) => {
      toast(ok ? 'Copied' : 'Press and hold the address, then tap Copy.');
      if (ok) { setDone(true); setTimeout(() => setDone(false), 1600); }
    })}
      aria-label={done ? 'Copied' : `Copy ${text}`} title={done ? 'Copied' : 'Copy'}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ring-[color-mix(in_srgb,var(--fg-2)_50%,transparent)]">
      {done
        ? <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        : copyIcon}
    </button>
  );
}

function HowTo({ q, children, first }: { q: ReactNode; children: ReactNode; first?: boolean }) {
  return (
    <details className={`group ${first ? '' : rule}`}>
      <summary className={`${row} cursor-pointer list-none`}>
        <span>{q}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-[var(--fg-2)] transition-transform group-open:rotate-45"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </summary>
      <ol className="flex list-decimal flex-col gap-xs px-lg pb-md pl-[42px] text-[var(--fg-2)]">{children}</ol>
    </details>
  );
}

// libraryOwner adds the Design Library email shortcuts (Nick's accounts only).
export function Help({ libraryOwner = false }: { libraryOwner?: boolean }) {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [toastNode, toast] = useToast();
  const load = () => inputs.tokens().then((r) => setTokens(r.tokens)).catch(() => {});
  useEffect(() => { load(); }, []);
  return (
    <section className="mx-auto flex w-full max-w-[560px] flex-col gap-xl">
      {toastNode}
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Help</h2>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Add from your phone</h3>
        <div className={group}>
          <GetShortcut first title="iPhone" sub={<>Share › Add to your <QMark /></>} onMade={load} toast={toast} />
          <GetShortcut which="screenshot" title="One-tap screenshot" sub="Action button or Back Tap" onMade={load} toast={toast} />
          <Row title="Android" sub={<>Chrome ⋮ › Add to Home screen, then Share › <QMark /></>} />
          <Row title="Email" sub={<span className="select-all">{EMAIL_IN}</span>}><CopyButton text={EMAIL_IN} toast={toast} /></Row>
        </div>
        <p className={note}>Get shortcut makes your key and copies it. Then tap Open shortcut and paste the key when Shortcuts asks. You can add up to 30 a day, and the same screenshot is only added once.</p>
      </div>

      {tokens.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className={heading}>Your keys</h3>
          <ul className={group}>
            {tokens.map((t, i) => (
              <li key={t.id} className={`${row} py-md ${i ? rule : ''}`}>
                <span className="flex min-w-0 flex-col gap-[2px]"><span className="truncate">{t.name}</span>
                  <span className="text-sm text-[var(--fg-2)]">Made {day(t.created_at)}{t.last_used_at ? ` · used ${day(t.last_used_at)}` : ''}</span></span>
                <button onClick={() => inputs.revokeToken(t.id).then(load)} className={rowAction}>Turn off</button>
              </li>
            ))}
          </ul>
          <p className={note}>Lost your phone? Turn its key off and its shortcut stops working.</p>
        </div>
      )}

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>How to</h3>
        <div className={group}>
          <HowTo first q="Set up the iPhone shortcut">
            <li>On your iPhone, tap Get shortcut. <QMark /> makes your key and copies it.</li>
            <li>Tap Open shortcut, then Add Shortcut, and paste your key when it asks.</li>
            <li>Lost the key? Come back here and tap it to copy it again.</li>
            <li>In any app, tap Share, then Add to your <QMark />. The first time, tap Allow.</li>
          </HowTo>
          <HowTo q="Screenshot with one tap">
            <li>Tap Get shortcut on One-tap screenshot, then Open shortcut, and paste your key.</li>
            <li>Put it on the Action button (Settings › Action Button › Shortcut) or Back Tap (Settings › Accessibility › Touch › Back Tap).</li>
            <li>Press it on anything you want to keep.</li>
          </HowTo>
          <HowTo q="Add from Android">
            <li>Open q.selflux.com in Chrome and sign in.</li>
            <li>Tap ⋮, then Add to Home screen.</li>
            <li>In any app, tap Share and pick <QMark />.</li>
          </HowTo>
          <HowTo q="Email things in">
            <li>Send screenshots or links to <a href={`mailto:${EMAIL_IN}`} className="underline underline-offset-4">{EMAIL_IN}</a> from the address you sign in with.</li>
            <li>The subject becomes the note. Mail from other addresses is ignored.</li>
          </HowTo>
          {libraryOwner && (
            <HowTo q="Send inspiration to the Design Library">
              <li>Put one hashtag in the subject (or the first line): <b>#lib</b> and Q picks the category, or <b>#poster</b>, <b>#art</b>, <b>#web</b>, <b>#motion</b>, <b>#photo</b> or <b>#ref</b>.</li>
              <li>Any other hashtag becomes a library tag, like <b>#swiss</b>. <b>#q</b> keeps it in Q even if it looks like inspiration.</li>
              <li>Without a hashtag, clear posters and art go to the library on their own. Anything unsure stays in Q with a Move to Design Library button.</li>
            </HowTo>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Feedback</h3>
        <a href={`mailto:${FEEDBACK}?subject=${encodeURIComponent('Q feedback')}`} className={`${row} rounded-[24px] bg-[var(--panel)] py-md`}>
          <span className="flex flex-col gap-[2px]"><span>Something not working, or an idea?</span><span className="text-sm text-[var(--fg)] underline decoration-1 underline-offset-4">{FEEDBACK}</span></span>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0"><path d="M4 10L10 4M5 4h5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </a>
      </div>
    </section>
  );
}
