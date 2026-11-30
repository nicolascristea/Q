import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import { QMark } from './Logo';

// Help: how to get things into Q from a phone. Keep the steps in line with what the app supports:
// Android gets Q in its share sheet (Web Share Target, once installed); iPhone doesn't, so it uses Mail, or a Send to Q shortcut that emails it.
export const EMAIL_IN = 'add@in.selflux.com';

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

// A link to another answer: opens it and scrolls it into view.
function See({ to, children }: { to: string; children: ReactNode }) {
  const go = (e: ReactMouseEvent) => {
    const el = document.getElementById(to) as HTMLDetailsElement | null;
    if (!el) return;
    e.preventDefault();
    el.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return <a href={`#${to}`} onClick={go} className="text-[var(--label)] underline underline-offset-4">{children}</a>;
}

function Steps({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-xs">
      <h4 className={label}>{title}</h4>
      <ol className="flex list-decimal flex-col gap-xs pl-lg">{children}</ol>
    </div>
  );
}

export function Help({ onSettings }: { onSettings: () => void }) {
  const addr = <code className="font-mono select-all">{EMAIL_IN}</code>;
  return (
    <section className="flex max-w-[720px] flex-col gap-lg">
      <h2 className="text-[32px] font-light tracking-[-1px] tablet:text-[38px]">Help</h2>
      <p className="text-[var(--fg-2)]">The quickest ways to get screenshots and links into <QMark /> from your phone.</p>

      <Faq id="home-screen" q={<>How do I add <QMark weight="medium" /> to my home screen?</>}>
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

      <Faq id="share" q={<>How do I share to <QMark weight="medium" /> from Photos, Maps or a website?</>}>
        <Steps title="Android">
          <li>Add <QMark /> to your home screen first (<See to="home-screen">how</See>). That's what puts <QMark /> in the Share menu.</li>
          <li>In any app, tap Share and pick <QMark />. You may need to tap More the first time.</li>
          <li><QMark /> opens on Add with the screenshot or link ready. Tap Send to <QMark />.</li>
        </Steps>
        <Steps title="iPhone">
          <li>iPhone doesn't let websites appear in the Share menu, so you add a small Send to <QMark /> shortcut once (<See to="send-to-q">how</See>). After that, Send to <QMark /> is in the Share menu.</li>
          <li>Or, without setting anything up: tap Share, pick Mail and send it to {addr} (<See to="email">more on email</See>).</li>
        </Steps>
      </Faq>

      <Faq id="send-to-q" q={<>How do I put Send to <QMark weight="medium" /> in my iPhone's Share menu?</>}>
        <p>You make a one-action shortcut that emails whatever you share to <QMark />. It takes about a minute, and there's nothing to install.</p>
        <Steps title="iPhone (Shortcuts app)">
          <li>Open Shortcuts, tap +, and name the shortcut Send to <QMark />.</li>
          <li>Tap the ⓘ button (or the name at the top), turn on Show in Share Sheet, and set it to receive only Images and URLs.</li>
          <li>Add the action Send Email. Set the recipient to {addr}, then tap the message area and pick Shortcut Input.</li>
          <li>Tap the arrow on Send Email. Set From to the address you sign in to <QMark /> with (mail from any other address is ignored), and turn off Show Compose Sheet so it sends without asking.</li>
          <li>Try it: in Photos or Safari, tap Share, then Send to <QMark />. The first time, allow it to send mail. You'll see it on the Add page under Recently sent, and it's read with the rest of your catches.</li>
        </Steps>
        <p className="text-sm text-[var(--fg-2)]">There's also a way that skips email and uses a personal key instead. It's more setup and works the same, so most people won't need it. It's under <button onClick={onSettings} className="underline underline-offset-4">Settings</button>, Add from your phone.</p>
      </Faq>

      <Faq id="email" q={<>Can I email things to <QMark weight="medium" />?</>}>
        <p>Yes. Send screenshots or links to {addr} from the address you sign in to <QMark /> with. Mail from any other address is ignored.</p>
        <ul className="flex list-disc flex-col gap-xs pl-lg">
          <li>Attach one or more screenshots, or paste a link in the subject or message.</li>
          <li>The subject is saved as a note, so a few words like "try in spring" help.</li>
          <li>Forwarding works too. Emails are read with the rest of your catches, usually within a day.</li>
          <li>On iPhone you can send a screenshot here in one tap: see <See to="screenshot-shortcut">one-tap screenshot</See>.</li>
        </ul>
      </Faq>

      <Faq id="screenshot-shortcut" q={<>How do I set up a one-tap screenshot that goes straight to <QMark weight="medium" />?</>}>
        <Steps title="iPhone (Shortcuts app)">
          <li>Open Shortcuts, tap +, and name the shortcut Screenshot to Q.</li>
          <li>Add the action Take Screenshot.</li>
          <li>Add the action Send Email. Set the recipient to {addr} (<See to="email">how email works</See>), the subject to "Screenshot", and the message to the Screenshot from the step before.</li>
          <li>Tap the arrow on Send Email. Set From to the address you sign in to <QMark /> with (mail from any other address is ignored), and turn off Show Compose Sheet so it sends without asking.</li>
          <li>To run it with a tap: Settings, Accessibility, Touch, Back Tap, Double Tap, then pick Screenshot to Q. On iPhones with an Action button you can choose it there instead.</li>
          <li>The first run asks for permission to take screenshots and send mail. Allow both.</li>
        </Steps>
        <Steps title="Android">
          <li>Android has no built-in way to do this in one tap. The closest is: take a screenshot (Power and Volume down), tap Share in the preview, and pick <QMark />. <QMark /> needs to be on your home screen for that (<See to="home-screen">how</See>).</li>
          <li>Automation apps like MacroDroid can take a screenshot and send it in one step, but that's set up in their own app and we haven't tested it.</li>
        </Steps>
      </Faq>

      <Faq id="limit" q={<>Is there a limit?</>}>
        <p>Members can send up to 30 screenshots or links a day, counting the Add screen, <See to="share">sharing</See> and <See to="email">email</See> together. Sending the same screenshot twice won't add it twice.</p>
      </Faq>
    </section>
  );
}
