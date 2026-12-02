import type { ReactNode } from 'react';
import { ItemCard } from '../components/ItemCard';
import { BacklogStep, Onboarding } from '../components/Onboarding';
import { bigGhost, note as noteCls } from '../components/ui';
import { Logo, QMark } from '../components/Logo';
import { group, heading, row, rowAction, rule, tick, pillField, pillInput, GoButton } from '../components/ui';
import { Toast } from '../components/edge/Toast';
import { Banner, Icon } from '../components/edge/Banner';
import { PendingCard } from '../components/edge/PendingCard';
import { Incoming } from '../components/Pending';
import type { Capture } from '../lib/api';
import { ConfirmSheet } from '../components/edge/ConfirmSheet';
import { CloseBar, DetailTop, Grid, ListHead, Nav, Page, Pills, TopBar, bigPrimary, bigSecondary, bigFull, bigFullOutline, family, item, label } from './kit';

const noop = () => {};
const open = noop;

const tartine = item('t', 'Tartine Manufactory', 'places', { address: '595 Alabama St, San Francisco, CA', shares: [family] });
const sauna = item('s', 'Sundrop Sauna', 'places', { address: '1 Main St, Petaluma, CA' });
const zuni = item('z', 'Zuni Café', 'places', { address: '1658 Market St, San Francisco, CA' });
const ramen = item('r', 'Marufuku Ramen', 'places', { address: '1581 Webster St, San Francisco, CA', shares: [{ ...family, by: 'Dea' }] });

// A Q in a line of text, the way the app writes the names of Qs.
const Qm = () => <QMark weight="regular" />;

const at = (minAgo: number) => new Date(Date.now() - minAgo * 60e3).toISOString();
const cap = (id: string, status: Capture['status'], minAgo: number, extra: Partial<Capture> = {}): Capture => ({
  id, source: 'email', status, captured_at: at(minAgo), processed_at: status === 'new' ? null : at(minAgo - 2), ig_post_url: null, note: null, items: 0, image_url: null, ...extra,
});
const incomingMock: Capture[] = [
  ...Array.from({ length: 7 }, (_, i) => cap(`r${i}`, 'new', 92 - i * 6)),
  cap('r7', 'processing', 20, { note: 'https://www.instagram.com/p/C9xkQ2/' }),
  cap('f1', 'no_items', 300),
  cap('f2', 'error', 400, { note: 'https://resy.com/cities/sf/venues/zuni' }),
  cap('d1', 'done', 600, { items: 2 }),
  cap('d2', 'done', 640, { items: 1, note: 'https://letterboxd.com/film/past-lives/' }),
];

export type Screen = { id: string; title: string; scenario: string; page: string; render: () => ReactNode };

export const SCREENS: Screen[] = [
  {
    id: 'backlog-today', page: 'account', title: 'Bring your backlog, today',
    scenario: 'Sign-up step 2 as it is on main: small Q on the left, 2 of 2 on the right.',
    render: () => <Page page="account" list={false}><BacklogStep onDone={noop} /></Page>,
  },
  {
    id: 'backlog-centred', page: 'account', title: 'Bring your backlog, Q centred',
    scenario: 'Sign-up step 2 with the Q centred like the Welcome step, and the step count under it.',
    render: () => <BacklogCentred />,
  },
  {
    id: 'onboarding', page: 'account', title: 'Welcome (the real first-run screen)',
    scenario: 'The live Onboarding component, now with the Q centred over the welcome like the sign-in and invite screens.',
    render: () => <Page page="account" list={false}><Onboarding initial={{ first: '', last: '' }} onDone={noop} /></Page>,
  },
  {
    id: 'undo-done', page: 'places', title: 'Undo after Mark done',
    scenario: 'You tap Mark done (twice) on Tartine, the sheet closes, the card leaves Places. A toast lets you take it back for 6 seconds. Same toast for Skip and Delete.',
    render: () => (
      <Page page="places">
        <ListHead tab="places" n={3} />
        <Grid>{[sauna, zuni, ramen].map((i) => <ItemCard key={i.id} item={i} onOpen={open} />)}</Grid>
        <Toast action="Undo">Tartine Manufactory is done</Toast>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'pending-cards', page: 'places', title: 'Just added, still reading',
    scenario: 'Something you added a minute ago appears at the front of the list straight away instead of vanishing until Q has read it. A screenshot Q could make nothing of, and a link it could not open, stay visible with what you can do about them.',
    render: () => (
      <Page page="places">
        <ListHead tab="places" n={5} />
        <Grid>
          <PendingCard tab="places" source="instagram.com/p/C9xk…" state="reading" note="Added just now" />
          <PendingCard tab="places" source="Screenshot, 7:41 AM" state="nothing" note="No place, film, book or event in it" />
          <PendingCard tab="places" source="resy.com/cities/sf/…" state="failed" note="The page wouldn’t open for Q" />
          <ItemCard item={tartine} onOpen={open} />
        </Grid>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'incoming-tab', page: 'places', title: 'Incoming: Places stays clean',
    scenario: 'Places shows only filed places. While Q reads what you sent, the top bar shows the turning Q and how many are in, next to Shared Qs. Tap it for Incoming.',
    render: () => (
      <Page page="places">
        <ListHead tab="places" n={4} incoming={[36, 1]} />
        <Grid>{[tartine, sauna, zuni, ramen].map((i) => <ItemCard key={i.id} item={i} onOpen={open} />)}</Grid>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'incoming-failed-only', page: 'places', title: 'Incoming: only a failure left',
    scenario: 'Nothing is reading, but one screenshot could not be read. The top bar shows a tray with a dot until you deal with it or a day passes.',
    render: () => (
      <Page page="places">
        <ListHead tab="places" n={4} incoming={[0, 1]} />
        <Grid>{[tartine, sauna, zuni, ramen].map((i) => <ItemCard key={i.id} item={i} onOpen={open} />)}</Grid>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'incoming-page', page: 'account', title: 'Incoming page',
    scenario: 'The page itself: Reading (oldest first, with a plain note when the reader is behind), Couldn\u2019t read with Try again or Remove, and what was filed today. Things leave Reading and appear in their tab as soon as they are filed.',
    render: () => (
      <Page page="account" list={false}>
        <CloseBar />
        <Incoming captures={incomingMock} onRetry={noop} onRemove={noop} />
      </Page>
    ),
  },
  {
    id: 'incoming-empty', page: 'account', title: 'Incoming, nothing in',
    scenario: 'Reached from a link or Back when everything is filed.',
    render: () => <Page page="account" list={false}><CloseBar /><Incoming captures={[]} onRetry={noop} onRemove={noop} /></Page>,
  },
  {
    id: 'offline-list', page: 'places', title: 'Offline, showing what you had',
    scenario: 'The phone loses signal (subway, Truckee). Instead of an error, Q keeps the last list it loaded and says how old it is. Add still opens and saves on the phone. Changes like Mark done wait until you are back.',
    render: () => (
      <Page page="places">
        <ListHead tab="places" n={4} below={<Banner icon="offline">You’re offline. This is your Q from <b className="font-medium">7:42 AM</b>. Anything you add waits on this phone.</Banner>} />
        <Grid>{[tartine, sauna, zuni, ramen].map((i) => <ItemCard key={i.id} item={i} onOpen={open} />)}</Grid>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'offline-add', page: 'places', title: 'Adding while offline',
    scenario: 'You paste a link with no signal. Today the Add sheet shows an error and keeps the link in the field. Proposed: Q keeps it in a queue on the phone and sends it when you are back online, shown in Recently added as Waiting.',
    render: () => <AddSheetMock msg={<><Icon name="clock" size={18} /><span>Saved on this phone. It goes to your <Qm /> when you’re back online.</span></>}
      recent={[['letterboxd.com/film/past-lives', 'Waiting for signal'], ['Tartine morning buns', 'In your Q']]} />,
  },
  {
    id: 'already-in-q', page: 'places', title: 'Already in your Q',
    scenario: 'You add a link that is already in your Q, or one Teo already shared in Family. Q says where it is and opens it, instead of a generic "already caught".',
    render: () => <AddSheetMock link="https://www.tartinebakery.com/manufactory"
      msg={<span className="flex flex-col gap-xs"><span>Tartine Manufactory is already in your <Qm />. Teo shared it in Family <Qm /> on Nov 28.</span><button className="self-start font-medium underline underline-offset-4">Open it</button></span>} />,
  },
  {
    id: 'update-ready', page: 'books', title: 'A new version is ready',
    scenario: 'A new build goes out while the app sits open on the home screen for days. The service worker notices and Q offers a reload at a calm moment, never mid-edit.',
    render: () => (
      <Page page="books">
        <ListHead tab="books" n={2} below={<Banner icon="update" action="Reload">A new version of Q is ready.</Banner>} />
        <Grid>{[item('b1', 'The Overstory', 'books', { kind: 'book' }), item('b2', 'Tomorrow, and Tomorrow, and Tomorrow', 'books', { kind: 'book' })].map((i) => <ItemCard key={i.id} item={i} onOpen={open} />)}</Grid>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'session-expired', page: 'account', title: 'Signed out in the background',
    scenario: 'The session expires or is revoked (signed out on another device, password-less link reused). Today every list shows "Couldn’t load your Q" with the raw API error. Proposed: one screen that knows who you were and gets you back to the same place.',
    render: () => (
      <Page page="account" list={false}>
        <div className="mx-auto flex min-h-[760px] w-full max-w-[420px] flex-col justify-center gap-xl">
          <div className="flex flex-col items-center gap-lg text-center">
            <Logo size={72} />
            <h1 className="text-[34px] leading-tight font-light tracking-[-0.5px]">Sign in again</h1>
            <p className="text-[var(--fg-2)]">You were signed out, so Q needs to check it’s you. Your Q is just as you left it.</p>
          </div>
          <div className="flex flex-col gap-md">
            <div className={pillField}><span className={`${pillInput} flex items-center`}>nick@example.com</span><GoButton label="Send code" onClick={noop} /></div>
            <button className="self-center text-sm font-medium text-[var(--label)]">Use a different email</button>
          </div>
        </div>
      </Page>
    ),
  },
  {
    id: 'share-signed-out', page: 'account', title: 'Shared to Q before signing in',
    scenario: 'Someone installs Q on their home screen, shares a link to it from Safari or Instagram, but has not signed in yet (or signed out). Q keeps the thing, signs them in, and finishes the add.',
    render: () => (
      <Page page="account" list={false}>
        <div className="mx-auto flex min-h-[760px] w-full max-w-[420px] flex-col justify-center gap-xl">
          <div className="flex flex-col items-center gap-lg text-center">
            <Logo size={56} />
            <h1 className="text-[34px] leading-tight font-light tracking-[-0.5px]">Sign in to add this</h1>
          </div>
          <div className={`${group} flex-row items-center gap-md p-md`}>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-[var(--panel)] text-xl">↗</span>
            <span className="flex min-w-0 flex-col"><span className="truncate font-medium">Past Lives (2023)</span><span className="truncate text-sm text-[var(--fg-2)]">letterboxd.com/film/past-lives</span></span>
          </div>
          <div className="flex flex-col gap-md">
            <div className={pillField}><span className={`${pillInput} flex items-center text-[var(--fg-2)]`}>Your email</span><GoButton label="Send code" onClick={noop} /></div>
            <p className="px-lg text-center text-sm text-[var(--fg-2)]">We’ll hold on to it. Once you’re in, it goes straight to your Q.</p>
          </div>
        </div>
      </Page>
    ),
  },
  {
    id: 'invite-wrong-account', page: 'account', title: 'Invite opened in the wrong account',
    scenario: 'Dea was invited as dea@…, but opens the invite on a laptop signed in as her work address. Today she lands in an empty Q with no Family. Proposed: say whose invite it is and give the two ways forward.',
    render: () => (
      <Page page="account" list={false}>
        <div className="mx-auto flex min-h-[760px] w-full max-w-[420px] flex-col justify-center gap-xl">
          <div className="flex flex-col items-center gap-lg text-center">
            <Logo size={56} />
            <h1 className="text-[34px] leading-tight font-light tracking-[-0.5px]">This invite is for another email</h1>
            <p className="text-[var(--fg-2)]">Nick invited <b className="font-medium text-[var(--fg)]">dea@example.com</b> to Family <Qm />. You’re signed in as <b className="font-medium text-[var(--fg)]">dea@work.example</b>.</p>
          </div>
          <div className="flex flex-col gap-sm">
            <button className={bigFull}>Sign in as dea@example.com</button>
            <button className={bigFullOutline}>Stay signed in here</button>
          </div>
          <p className="px-lg text-center text-sm text-[var(--fg-2)]">To use this account instead, ask Nick to invite dea@work.example.</p>
        </div>
      </Page>
    ),
  },
  {
    id: 'removed-from-q', page: 'account', title: 'Removed from a shared Q',
    scenario: 'The owner removes you, or deletes the Q. The things only shared there quietly disappear from your lists, which looks like a bug. Shared Qs explains it once.',
    render: () => (
      <Page page="account" list={false}>
        <TopBar groups />
        <section className="mx-auto flex w-full max-w-[560px] flex-col gap-lg">
          <h2 className="text-[32px] font-light tracking-[-1px]">Shared Qs</h2>
          <Banner icon="people" onDismiss={noop}>Sam removed you from <span className="whitespace-nowrap">Close friends <Qm />.</span> The 12 things shared there have left your lists. Anything you added to your own Q stays.</Banner>
          <Banner icon="people" onDismiss={noop}>Jo deleted Sam &amp; me <Qm />. The 1 thing in it stays in Jo’s Q.</Banner>
          <h3 className={heading}>Share what I add with</h3>
          <div className={group}>
            <div className={row}><span>Family <Qm /></span>{tick}</div>
            <div className={`${row} ${rule}`}><span>Just my <Qm /></span></div>
          </div>
        </section>
      </Page>
    ),
  },
  {
    id: 'owner-leave', page: 'account', title: 'The owner wants to leave',
    scenario: 'Nick owns Family and taps Leave. Today the owner has no Leave row at all. Proposed: pick the next owner from a dropdown and leave, or delete the Q for everyone. Cancel is worded like the other sheets.',
    render: () => <OwnerLeave open={false} />,
  },
  {
    id: 'owner-leave-picker', page: 'account', title: 'Picking the next owner',
    scenario: 'The New owner dropdown open: everyone in Family, most active first, with the current pick ticked.',
    render: () => <OwnerLeave open />,
  },
  {
    id: 'delete-shared', page: 'places', title: 'Deleting something others have',
    scenario: 'You added Zuni Café and it is in Family. Delete today removes it for Teo and Dea too, without saying so. Proposed: say who has it and offer the gentler choice first.',
    render: () => (
      <Page page="places" list={false}>
        <DetailTop it={{ ...zuni, shares: [{ ...family, mine: true, by: 'Nick' }] }} actions={<button className={bigPrimary}>Mark done</button>} />
        <ConfirmSheet title="Delete Zuni Café?" actions={[
          { label: 'Take it out of my lists', kind: 'primary' },
          { label: 'Delete for everyone' },
          { label: 'Cancel', kind: 'quiet' },
        ]}>
          <p>Teo and Dea have it in Family <Qm />, with 2 notes. Taking it out of your lists leaves it with them.</p>
        </ConfirmSheet>
      </Page>
    ),
  },
  {
    id: 'past-event', page: 'events', title: 'An event that has passed',
    scenario: 'An event in your to-do list has happened. Rather than sit there as "Past · Nov 8" forever, its detail asks once whether you went, and the list offers to tidy all of them.',
    render: () => (
      <Page page="events" list={false}>
        <DetailTop it={item('e', 'Bonobo at the Greek', 'events', { kind: 'event', address: 'Greek Theatre, Berkeley, CA', expires_at: '2026-11-08' })} byline="Sat, Nov 8 · 7:30 PM" />
        <div className="flex flex-col gap-md rounded-[20px] bg-[var(--panel)] p-lg shadow-inset-subtle">
          <p className="text-lg">This was 3 weeks ago. Did you go?</p>
          <div className="flex gap-sm">
            <button className={bigPrimary}>I went</button>
            <button className={bigSecondary}>Missed it</button>
          </div>
          <p className="text-sm text-[var(--fg-2)]">I went marks it done. Missed it skips it. Both move it to Activity.</p>
        </div>
        <p className={label}>Links</p>
      </Page>
    ),
  },
  {
    id: 'location-off', page: 'places', title: 'Location is turned off',
    scenario: '"My location now" when the browser or iPhone has location blocked for Q. Today the menu shows a one-line error. Proposed: say exactly where the switch is, and offer the homes instead, right there.',
    render: () => (
      <Page page="places">
        <ListHead tab="places" n={4} pills={
          <div className="seg" data-open="">
            <span><button className="flex h-11 items-center justify-center gap-xs text-base font-medium">25 miles</button></span>
            <span><button aria-expanded="true" className="flex h-11 items-center justify-center gap-xs text-base font-medium"><span className="font-normal text-[var(--fg-2)]">of</span> here</button>

            <div className="menu-panel absolute inset-x-0 top-full z-20 flex flex-col rounded-b-[22px] p-sm">
              {['My nearest home', 'San Francisco', 'Truckee'].map((o) => <button key={o} className="flex h-11 items-center justify-between rounded-[14px] px-md text-left text-base">{o}</button>)}
              <button className="flex h-11 items-center justify-between rounded-[14px] px-md text-left text-base text-[var(--fg-2)]">My location now <Icon name="lock" size={18} /></button>
              <div className="divider" />
              <div className="flex flex-col gap-xs px-md py-sm text-sm leading-relaxed">
                <p className="font-medium">Location is off for Q</p>
                <p className="text-[var(--fg-2)]">On iPhone: Settings › Privacy &amp; Security › Location Services › Safari Websites › While Using. Then tap My location now again.</p>
              </div>
            </div>
            </span>
          </div>
        } />
        <Grid>{[tartine, sauna].map((i) => <ItemCard key={i.id} item={i} onOpen={open} />)}</Grid>
        <Nav />
      </Page>
    ),
  },
  {
    id: 'delete-account', page: 'account', title: 'Delete your account',
    scenario: 'Needed before the App Store (Apple requires in-app account deletion) and fair on the web too. At the foot of Account › Profile: Download your Q as a CSV, then Delete account, which spells out what happens to shared things.',
    render: () => (
      <Page page="account" list={false}>
        <CloseBar />
        <section className="mx-auto flex w-full max-w-[560px] flex-col gap-lg">
          <h2 className="text-[32px] font-light tracking-[-1px]">Account</h2>
          <h3 className={heading}>Your data</h3>
          <div className={group}>
            <button className={`${row} text-left`}><span>Download your <Qm /></span><span className={rowAction}>CSV</span></button>
            <button className={`${row} ${rule} text-left`}>Delete account</button>
          </div>
        </section>
        <ConfirmSheet title="Delete your Q account?" actions={[
          { label: 'Delete my account', kind: 'primary' },
          { label: 'Download a CSV first' },
          { label: 'Cancel', kind: 'quiet' },
        ]}>
          <p>Your Q, your notes, tags, homes and sign-in go for good. 214 things and 1,120 screenshots.</p>
          <p>The CSV has one row per thing: title, type, status, tags, notes, links, address and the Qs it’s in.</p>
          <p>Family <Qm /> passes to Teo. What you shared in Close friends <Qm /> leaves it.</p>
          <div className={`${pillField} h-14`}><span className={`${pillInput} flex items-center text-base text-[var(--fg-2)]`}>Type DELETE to confirm</span></div>
        </ConfirmSheet>
      </Page>
    ),
  },
  {
    id: 'long-content', page: 'music', title: 'Long names and small screens',
    scenario: 'A 320 px wide phone (iPhone SE, or Display Zoom) with real-world long titles, a long Q name, emoji and an accented name. Titles wrap, never clip. The shared pill truncates with an ellipsis.',
    render: () => (
      <Page page="music">
        <ListHead tab="music" n={3} pills={<Pills left="All types" right="Any distance" />} />
        <Grid>
          <ItemCard item={item('m1', 'Sufjan Stevens — Illinois (Deluxe 20th Anniversary Edition) 🎺', 'music', { kind: 'album', shares: [{ ...family, by: 'Anaïs-Margaux', group: 'Weekend ski crew & the Tahoe house' }] })} onOpen={open} />
          <ItemCard item={item('m2', 'Björk', 'music', { kind: 'artist' })} onOpen={open} />
          <ItemCard item={item('m3', 'Floating Points, Pharoah Sanders & The London Symphony Orchestra – Promises', 'music', { kind: 'album' })} onOpen={open} />
        </Grid>
        <Nav />
      </Page>
    ),
  },
];

// Leaving a shared Q you own: pick who looks after it next, or delete it for everyone.
const members = [['Teo', '12 things'], ['Dea', '9 things'], ['Sam', '3 things'], ['Priya', '1 thing']];
function OwnerLeave({ open }: { open: boolean }) {
  const caret = <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true" className={open ? 'rotate-180' : ''}><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
  const menu = 'bg-[color-mix(in_srgb,var(--ground)_62%,black)]';
  return (
    <Page page="account" list={false}>
      <TopBar groups />
      <section className="mx-auto flex w-full max-w-[560px] flex-col gap-lg">
        <h2 className="text-[32px] font-light tracking-[-1px]">Shared Qs</h2>
        <div className="flex items-baseline justify-between px-lg"><h3 className="text-[22px] font-light">Family <Qm /></h3><span className="text-sm text-[var(--fg-2)]">25 things</span></div>
      </section>
      <ConfirmSheet title={<>Before you leave Family <Qm /></>} actions={[
        { label: 'Make Teo the owner and leave', kind: 'primary' },
        { label: 'Delete Family Q for everyone' },
        { label: 'Cancel', kind: 'quiet' },
      ]}>
        <p>You own it, so someone needs to look after it. The new owner can invite and remove people.</p>
        <div className="relative">
          <button aria-expanded={open} aria-haspopup="listbox"
            className={`flex h-14 w-full items-center justify-between px-lg text-[var(--fg)] ${open ? `${menu} rounded-t-[28px]` : 'rounded-full bg-[var(--panel)] shadow-inset-subtle'}`}>
            <span className="text-[var(--fg-2)]">New owner</span>
            <span className="flex items-center gap-sm text-lg font-medium">Teo {caret}</span>
          </button>
          {open && (
            <div role="listbox" aria-label="New owner" className={`absolute inset-x-0 top-full z-10 flex flex-col rounded-b-[28px] p-sm shadow-[0_18px_30px_-8px_rgba(0,0,0,.45)] ${menu}`}>
              {members.map(([n, c], i) => (
                <button key={n} role="option" aria-selected={i === 0} className="flex h-12 items-center justify-between rounded-[16px] px-md text-left text-[var(--fg)]">
                  <span className="flex flex-col"><span className="text-base">{n}</span></span>
                  <span className="flex items-center gap-md text-sm text-[var(--fg-2)]">{c}{i === 0 && tick}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <p>The 7 things you added there leave it when you go. Everyone else’s stay.</p>
      </ConfirmSheet>
    </Page>
  );
}

// Proposal: step 2 of sign-up with the same centred Q as the Welcome step.
function BacklogCentred() {
  return (
    <Page page="account" list={false}>
      <main className="mx-auto flex min-h-[760px] max-w-[440px] flex-col justify-center gap-xl px-xs">
        <div className="flex flex-col items-center gap-lg text-center">
          <Logo size={72} />
          <div className="flex flex-col gap-xs">
            <span className="text-sm tracking-[0.12em] uppercase text-[var(--label)]">Step 2 of 2</span>
            <h1 className="text-[38px] leading-tight font-light tracking-[-1px]">Bring your backlog</h1>
            <p className="text-[var(--fg-2)]">All those screenshots of places, shows, books and things to buy. Pick up to 500 and <Qm /> files what it finds.</p>
          </div>
        </div>
        <div className="flex flex-col gap-sm">
          <button className="flex items-center gap-md rounded-[28px] bg-[var(--panel)] p-md text-left">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-9 9" /></svg>
            </span>
            <span className="flex flex-col">
              <span className="text-lg font-medium">Choose screenshots</span>
              <span className="text-sm text-[var(--fg-2)]">Up to 500 now. 30 a day after that.</span>
            </span>
          </button>
          <p className={noteCls}>In Photos, open Screenshots, tap Select, then drag across rows to pick lots at once. Screenshots with nothing to file, like texts or receipts, are deleted once they're read.</p>
        </div>
        <div className="flex flex-col gap-sm">
          <button className={bigGhost}>Skip for now</button>
          <p className="text-center text-sm text-[var(--fg-2)]">You can do this later from Add.</p>
        </div>
      </main>
    </Page>
  );
}

// The Add sheet, drawn still, with a message and a Recently added list.
function AddSheetMock({ link = '', msg, recent = [] }: { link?: string; msg: ReactNode; recent?: [string, string][] }) {
  const soft = 'bg-[color-mix(in_srgb,var(--ground)_9%,transparent)]';
  return (
    <Page page="places">
      <TopBar />
      <div className="fixed inset-0 z-40">
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-x-0 bottom-0 top-[56px] flex flex-col rounded-t-[32px] bg-[var(--fg)] text-[var(--ground)]">
          <div className="mx-auto flex w-full max-w-[560px] flex-col gap-lg px-lg pt-md pb-[28px]">
            <span className="mx-auto h-[5px] w-10 rounded-full bg-[var(--ground)] opacity-20" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h2 className="text-[34px] leading-tight font-light tracking-[-1px]">Add to your <QMark weight="light" /></h2>
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${soft}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
              </span>
            </div>
            <div className={`flex h-16 items-center gap-xs rounded-full p-[6px] pl-lg ${soft}`}>
              <span className={`min-w-0 flex-1 truncate text-lg ${link ? '' : 'opacity-55'}`}>{link || 'Paste a link'}</span>
              <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--ground)] text-[var(--fg)]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
            </div>
            <p role="status" className="flex items-start gap-sm rounded-[20px] bg-[var(--ground)] px-lg py-md text-[var(--fg)]">{msg}</p>
            {recent.length > 0 && (
              <div className="flex flex-col gap-xs pt-sm">
                <h3 className="text-sm font-medium opacity-70">Recently added</h3>
                <ul className="flex flex-col">
                  {recent.map(([t, s], i) => (
                    <li key={t} className={`flex items-center gap-md py-sm ${i ? 'border-t border-[color-mix(in_srgb,var(--ground)_12%,transparent)]' : ''}`}>
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${soft}`}>↗</span>
                      <span className="min-w-0 flex-1 truncate">{t}</span>
                      <span className="shrink-0 text-sm opacity-70">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}

