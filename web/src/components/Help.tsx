import type { ReactNode } from 'react';
import { QMark } from './Logo';
import { GetShortcut } from './SendToQ';

// Help: how to get things into Q from a phone, kept short. Keep the steps in line with what the app supports:
// iPhone uses the ready-made Add to your Q and Screenshot to your Q Shortcuts (one tap makes and copies a key); Android gets Q in its share sheet
// (Web Share Target, once installed); anyone can email.
export const EMAIL_IN = 'add@in.selflux.com';
// Where Feedback & suggestions goes. Nick asked for this address to be shown.
const FEEDBACK = 'selflux@gmail.com';

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';

function Faq({ id, q, children }: { id: string; q: ReactNode; children: ReactNode }) {
  return (
    <details id={id} className="group scroll-mt-lg rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
      <summary className="cursor-pointer list-none font-medium">
        <span className="flex items-center justify-between gap-md"><span>{q}</span><span aria-hidden="true" className="text-[var(--fg-2)] group-open:rotate-45">+</span></span>
      </summary>
      <div className="mt-md flex flex-col gap-md">{children}</div>
    </details>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="flex list-decimal flex-col gap-xs pl-lg">{children}</ol>;
}

export function Help() {
  const addr = <code className="font-mono select-all">{EMAIL_IN}</code>;
  return (
    <section className="flex max-w-[720px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Help</h2>
      <p className="text-[var(--fg-2)]">Three ways to add screenshots and links to your <QMark /> from your phone.</p>

      <div className="flex flex-col gap-sm">
        <h3 className={label}>iPhone</h3>
        <Steps>
          <li>On your iPhone, tap the button below. <QMark /> makes your key, copies it, and opens the shortcut.</li>
          <li>Tap Add Shortcut. When it asks for your key, paste it.</li>
          <li>In any app, tap Share, then Add to your <QMark />. The first time, tap Allow.</li>
        </Steps>
        <GetShortcut />
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={label}>Android</h3>
        <Steps>
          <li>Open q.selflux.com in Chrome and sign in.</li>
          <li>Tap ⋮, then Add to Home screen (or Install app).</li>
          <li>In any app, tap Share and pick <QMark />. You may need to tap More the first time.</li>
        </Steps>
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={label}>Email, any phone</h3>
        <p>Email screenshots or links to {addr} to add them to your <QMark />. Send from the address you sign in with: mail from other addresses is ignored. The subject becomes the note.</p>
        <p className="text-sm text-[var(--fg-2)]">In a shortcut that sends email, tap the arrow on Send Email and set From to your sign-in address.</p>
      </div>

      <Faq id="screenshot-shortcut" q={<>Add a screenshot to your <QMark weight="medium" /> with one tap (iPhone)</>}>
        <Steps>
          <li>On your iPhone, tap the button below. <QMark /> makes a key, copies it, and opens the shortcut. Tap Add Shortcut and paste the key when it asks.</li>
          <li>Put it on the Action button (Settings, Action Button, Shortcut), or on Back Tap (Settings, Accessibility, Touch, Back Tap, Double Tap).</li>
          <li>Press it on anything you want to keep. It says Added to your <QMark /> when it's done.</li>
        </Steps>
        <GetShortcut which="screenshot" />
      </Faq>

      <p className="text-sm text-[var(--fg-2)]">You can add up to 30 a day. The same screenshot is only added once.</p>

      <div className="flex flex-col gap-sm border-t border-[var(--fg-2)]/40 pt-lg">
        <h3 className={label}>Feedback &amp; suggestions</h3>
        <p>Something not working, or an idea for <QMark />? We'd love to hear it.</p>
        <a href={`mailto:${FEEDBACK}?subject=${encodeURIComponent('Q feedback')}`}
          className="flex h-10 items-center self-start rounded-sm px-md font-medium ring-1 ring-[var(--fg)]">
          Email {FEEDBACK}
        </a>
      </div>
    </section>
  );
}
