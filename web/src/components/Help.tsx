import type { ReactNode } from 'react';
import { QMark } from './Logo';

// Help: how to get things into Q from a phone. Keep the steps in line with what the app supports:
// Android gets Q in its share sheet (Web Share Target, once installed); iPhone doesn't, so it uses Mail or the Send to Q Shortcut.
export const EMAIL_IN = 'add@in.selflux.com';

const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';

function Faq({ q, children }: { q: ReactNode; children: ReactNode }) {
  return (
    <details className="group rounded-sm bg-[var(--panel)] p-md shadow-inset-subtle">
      <summary className="cursor-pointer list-none font-medium">
        <span className="flex items-center justify-between gap-md"><span>{q}</span><span aria-hidden="true" className="text-[var(--fg-2)] group-open:rotate-45">+</span></span>
      </summary>
      <div className="mt-md flex flex-col gap-md">{children}</div>
    </details>
  );
}

function Steps({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-xs">
      <h4 className={label}>{title}</h4>
      <ol className="flex list-decimal flex-col gap-xs pl-lg">{children}</ol>
    </div>
  );
}

export function Help({ email, onSettings }: { email: string; onSettings: () => void }) {
  const addr = <code className="font-mono select-all">{EMAIL_IN}</code>;
  return (
    <section className="flex max-w-[720px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Help</h2>
      <p className="text-[var(--fg-2)]">The quickest ways to get screenshots and links into <QMark /> from your phone.</p>

      <Faq q={<>How do I add <QMark weight="medium" /> to my home screen?</>}>
        <Steps title="iPhone (Safari)">
          <li>Open q.selflux.com in Safari and sign in.</li>
          <li>Tap the Share button. On iOS 26 it's inside the ••• menu next to the address bar.</li>
          <li>Scroll down and tap Add to Home Screen. Leave Open as Web App on, then tap Add.</li>
        </Steps>
        <Steps title="Android (Chrome)">
          <li>Open q.selflux.com in Chrome and sign in.</li>
          <li>Tap the ⋮ menu, then Add to Home screen (or Install app), then Install.</li>
          <li>Open <QMark /> from its new icon. Sign in again if it asks, since the home-screen app keeps its own sign-in.</li>
        </Steps>
      </Faq>

      <Faq q={<>How do I share to <QMark weight="medium" /> from Photos, Maps or a website?</>}>
        <Steps title="Android">
          <li>Add <QMark /> to your home screen first (above). That's what puts <QMark /> in the Share menu.</li>
          <li>In any app, tap Share and pick Q. You may need to tap More the first time.</li>
          <li><QMark /> opens on Add with the screenshot or link ready. Tap Send to <QMark />.</li>
        </Steps>
        <Steps title="iPhone">
          <li>iPhone doesn't let websites appear in the Share menu, so use Mail or the Send to <QMark /> Shortcut instead.</li>
          <li>With Mail: tap Share, pick Mail and send it to {addr} (see the email question below).</li>
          <li>With the Shortcut: make a key under <button onClick={onSettings} className="underline underline-offset-4">Settings</button>, Add from your phone, then build the Send to <QMark /> Shortcut from the steps there. After that, Send to <QMark /> shows up in the Share menu.</li>
        </Steps>
      </Faq>

      <Faq q={<>Can I email things to <QMark weight="medium" />?</>}>
        <p>Yes. Send screenshots or links to {addr}{email ? <> from <strong>{email}</strong>, the address you sign in to <QMark /> with</> : <> from the address you sign in to <QMark /> with</>}. Mail from any other address is ignored.</p>
        <ul className="flex list-disc flex-col gap-xs pl-lg">
          <li>Attach one or more screenshots, or paste a link in the subject or message.</li>
          <li>The subject is saved as a note, so a few words like "try in spring" help.</li>
          <li>Forwarding works too. Emails are read with the rest of your catches, usually within a day.</li>
        </ul>
      </Faq>

      <Faq q={<>Can one tap take a screenshot and email it to <QMark weight="medium" />?</>}>
        <Steps title="iPhone (Shortcuts app)">
          <li>Open Shortcuts, tap +, and name the shortcut Screenshot to Q.</li>
          <li>Add the action Take Screenshot.</li>
          <li>Add the action Send Email. Set the recipient to {addr}, the subject to "Screenshot", and the message to the Screenshot from the step before.</li>
          <li>Tap the arrow on Send Email and turn off Show Compose Sheet, so it sends without asking. It sends from your default Mail account, which must be the address you sign in to <QMark /> with.</li>
          <li>To run it with a tap: Settings, Accessibility, Touch, Back Tap, Double Tap, then pick Screenshot to Q. On iPhones with an Action button you can choose it there instead.</li>
          <li>The first run asks for permission to take screenshots and send mail. Allow both.</li>
        </Steps>
        <Steps title="Android">
          <li>Android has no built-in way to do this in one tap. The closest is: take a screenshot (Power and Volume down), tap Share in the preview, and pick Q.</li>
          <li>Automation apps like MacroDroid can take a screenshot and send it in one step, but that's set up in their own app and we haven't tested it.</li>
        </Steps>
      </Faq>

      <Faq q={<>Is there a limit?</>}>
        <p>Members can send up to 30 screenshots or links a day. Sending the same screenshot twice won't add it twice.</p>
      </Faq>
    </section>
  );
}
