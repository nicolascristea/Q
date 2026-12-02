// Dev-only mock of admin friend invites (not wired in). Open /mock-invites.html?s=<id> or with no ?s for all screens.
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import { Logo, QMark } from '../components/Logo';
import { GoButton, bigGhost, group, heading, note, pillField, pillInput, row, rowAction, rule } from '../components/ui';

const input = 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-[var(--fg-2)]';
const dim = 'text-[var(--fg-2)]';

function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <main className={`flex min-h-[844px] flex-col gap-xl px-lg pt-2xl pb-xl ${className}`}>{children}</main>;
}

function Status({ who, what, action, muted }: { who: string; what: string; action?: string; muted?: boolean }) {
  return (
    <li className={`${row} py-sm`}>
      <span className="flex min-w-0 flex-col">
        <span className={`truncate ${muted ? dim : ''}`}>{who}</span>
        <span className={`text-sm ${dim}`}>{what}</span>
      </span>
      {action && <span className={rowAction}>{action}</span>}
    </li>
  );
}

// 1. Invites, the admin page. Only Nick's accounts see the entry in the account menu.
function Admin({ sent = false }: { sent?: boolean }) {
  return (
    <Page>
      <div className="flex flex-col gap-sm">
        <h2 className="text-[32px] font-light tracking-[-1px]">Invite friends</h2>
        <p className={dim}>Each invite carries its own key. It works once, for 30 days. Only you see this page.</p>
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Send an invite</h3>
        <div className={group}>
          <div className={row}><input className={input} placeholder="Email" defaultValue={sent ? '' : 'sam@example.com'} /></div>
          <div className={`${row} ${rule}`}><input className={input} placeholder="Name (optional)" defaultValue={sent ? '' : 'Sam'} /></div>
          <div className={`${row} ${rule} py-sm`}><textarea rows={2} className={`${input} resize-none py-xs`} placeholder="A line from you (optional)" defaultValue={sent ? '' : 'The app I keep telling you about. Put your restaurant list in it.'} /></div>
          <div className={`${row} ${rule}`}><span className={dim}>Also add to</span><span className="font-medium">Nobody <span className={dim}>›</span></span></div>
        </div>
        <button className="h-14 rounded-full bg-[var(--fg)] text-lg font-medium text-[var(--ground)]">Send invite</button>
        {sent && <p role="status" className="px-lg text-sm">Sent to sam@example.com. Key <span className="font-mono">QK7X-M2PQ</span> copied too, if you'd rather text it.</p>}
      </div>

      <div className="flex flex-col gap-sm">
        <div className="flex items-baseline justify-between px-lg">
          <h3 className={heading.replace('px-lg ', '')}>Invites</h3>
          <span className={`text-sm ${dim}`}>2 of 4 joined</span>
        </div>
        <ul className={group}>
          {sent && <Status who="Sam · sam@example.com" what="Sent just now · QK7X-M2PQ" action="Copy link" />}
          <li className={sent ? rule : ''}><Status who="Dea · dea@example.com" what="Joined Dec 1" /></li>
          <li className={rule}><Status who="Teo · teo@example.com" what="Joined Nov 29" /></li>
          <li className={rule}><Status who="Ana · ana@example.com" what="Sent Nov 30, not used yet · ends Dec 30" action="Resend" /></li>
          <li className={rule}><Status who="lee@example.com" what="Ended Nov 28, never used" action="Send again" muted /></li>
        </ul>
        <p className={note}>Tap an invite to copy its link, resend it or cancel it.</p>
      </div>

      <div className="flex flex-col gap-sm">
        <h3 className={heading}>Asked to join</h3>
        <ul className={group}>
          <li><Status who="jo@example.com" what="From the sign-in page, Dec 1" action="Invite" /></li>
        </ul>
        <p className={note}>Request access on the sign-in page lands here, instead of opening an email.</p>
      </div>
    </Page>
  );
}

// 3. The email the friend gets. Sent from Q, replies go to Nick.
function Email() {
  return (
    <div className="min-h-[844px] bg-[#f3f3f1] px-md py-xl text-[#1b1b1b]" style={{ ['--fg' as string]: '#1b1b1b', ['--ground' as string]: '#f3f3f1' }}>
      <div className="mb-md flex flex-col gap-[2px] px-sm text-sm text-[#555]">
        <span><b className="text-[#1b1b1b]">From:</b> Nick via Q &lt;invites@selflux.com&gt;</span>
        <span><b className="text-[#1b1b1b]">Reply-to:</b> Nick</span>
        <span><b className="text-[#1b1b1b]">Subject:</b> Nick invited you to Q</span>
      </div>
      <div className="flex flex-col gap-lg rounded-[24px] bg-white p-xl">
        <Logo size={56} />
        <h1 className="text-[30px] leading-tight font-light tracking-[-0.5px]">Nick invited you to <QMark weight="light" /></h1>
        <p className="border-l-2 border-[#ccc] pl-md italic text-[#444]">The app I keep telling you about. Put your restaurant list in it.</p>
        <p>Q is your queue of things to read, watch, listen to and visit. Screenshot something, and Q files it for you.</p>
        <span className="flex h-14 items-center justify-center rounded-full bg-[#1b1b1b] text-lg font-medium text-white">Open your invite</span>
        <p className="text-sm text-[#555]">Or go to q.selflux.com and use this key:</p>
        <p className="text-center font-mono text-[26px] tracking-[0.15em]">QK7X-M2PQ</p>
        <p className="text-sm text-[#555]">The key works once, for 30 days. Sign in with any email you like.</p>
      </div>
    </div>
  );
}

// 4. Opening the invite link: q.selflux.com/join/QK7X-M2PQ. Key already filled in.
function Join({ bad = false }: { bad?: boolean }) {
  return (
    <main className="mx-auto flex min-h-[844px] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl">
      <div className="flex flex-col items-center gap-md text-center">
        <h1><Logo size={84} /></h1>
        <h2 className="text-[34px] leading-tight font-light tracking-[-0.5px]">{bad ? 'That key has been used' : <>Nick invited you</>}</h2>
        <p className={`text-lg ${dim}`}>{bad ? <>Each key opens one <QMark />. If it's yours and you've already joined, just sign in. Otherwise ask Nick for a new one.</> : <>Sign in with your email to start your own <span className="whitespace-nowrap"><QMark />.</span> Your queue of things to read, watch, listen to and visit.</>}</p>
      </div>
      {bad ? (
        <div className="flex flex-col gap-sm">
          <span className={bigGhost}>Sign in</span>
          <span className={bigGhost}>Ask Nick for a new key</span>
        </div>
      ) : (
        <div className="flex flex-col gap-md">
          <div className={`flex items-center justify-between rounded-full bg-[var(--panel)] px-lg py-md`}>
            <span className={dim}>Invite key</span><span className="font-mono tracking-[0.15em]">QK7X-M2PQ</span>
          </div>
          <div className={pillField}>
            <input className={pillInput} placeholder="Your email" defaultValue="sam@example.com" />
            <GoButton label="Send sign-in code" />
          </div>
        </div>
      )}
    </main>
  );
}

// 5. Sign-in page for someone with a key but no link: a new "I have a key" line under Request access.
function SignInKey() {
  return (
    <main className="mx-auto flex min-h-[844px] max-w-[440px] flex-col justify-center gap-xl px-lg py-xl">
      <div className="flex flex-col items-center gap-md text-center">
        <h1><Logo size={84} /></h1>
        <p className={`text-lg ${dim}`}>Your queue of things to read, watch, listen to and visit.</p>
      </div>
      <div className="flex flex-col gap-md">
        <div className={pillField}>
          <input className={pillInput} placeholder="Your email" />
          <GoButton label="Send sign-in code" />
        </div>
        <div className="flex flex-col gap-sm pt-lg">
          <p className={`text-center text-sm ${dim}`}>Q is invite-only. Not a member yet?</p>
          <div className={pillField}>
            <input className={`${pillInput} font-mono tracking-[0.15em]`} placeholder="Invite key" defaultValue="QK7X-M2PQ" />
            <GoButton label="Use key" />
          </div>
          <span className={bigGhost}>Request access</span>
        </div>
      </div>
    </main>
  );
}

const SCREENS: { id: string; title: string; el: ReactNode; page?: string }[] = [
  { id: 'admin', title: '1. Invite friends (admin only)', el: <Admin /> },
  { id: 'admin-sent', title: '2. After Send invite', el: <Admin sent /> },
  { id: 'email', title: '3. The email your friend gets', el: <Email /> },
  { id: 'join', title: '4. Opening the invite link', el: <Join />, page: 'places' },
  { id: 'signin-key', title: '5. Sign in with a key, no link', el: <SignInKey />, page: 'places' },
  { id: 'join-used', title: '6. Used or ended key', el: <Join bad />, page: 'places' },
];

function Frame({ s }: { s: (typeof SCREENS)[number] }) {
  return (
    <div className="flex flex-col gap-sm">
      <p className="text-sm text-[#bbb]">{s.title}</p>
      <div data-page={s.page ?? 'account'} className="w-[390px] overflow-hidden rounded-[36px] bg-[var(--ground)] text-[var(--fg)]">{s.el}</div>
    </div>
  );
}

function App() {
  const id = new URLSearchParams(window.location.search).get('s');
  const one = SCREENS.find((s) => s.id === id);
  if (one) return <div data-page={one.page ?? 'account'} className="w-[390px] bg-[var(--ground)] text-[var(--fg)]">{one.el}</div>;
  return <div className="flex flex-wrap gap-xl bg-[#111] p-xl">{SCREENS.map((s) => <Frame key={s.id} s={s} />)}</div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
