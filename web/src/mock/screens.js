import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ItemCard } from '../components/ItemCard';
import { BacklogStep, Onboarding } from '../components/Onboarding';
import { bigGhost, note as noteCls } from '../components/ui';
import { Logo, QMark } from '../components/Logo';
import { group, heading, row, rowAction, rule, tick, pillField, pillInput, GoButton } from '../components/ui';
import { Toast } from '../components/edge/Toast';
import { Banner, Icon } from '../components/edge/Banner';
import { PendingCard } from '../components/edge/PendingCard';
import { ConfirmSheet } from '../components/edge/ConfirmSheet';
import { CloseBar, DetailTop, Grid, ListHead, Nav, Page, Pills, TopBar, bigPrimary, bigSecondary, bigFull, bigFullOutline, family, item, label } from './kit';
const noop = () => { };
const open = noop;
const tartine = item('t', 'Tartine Manufactory', 'places', { address: '595 Alabama St, San Francisco, CA', shares: [family] });
const sauna = item('s', 'Sundrop Sauna', 'places', { address: '1 Main St, Petaluma, CA' });
const zuni = item('z', 'Zuni Café', 'places', { address: '1658 Market St, San Francisco, CA' });
const ramen = item('r', 'Marufuku Ramen', 'places', { address: '1581 Webster St, San Francisco, CA', shares: [{ ...family, by: 'Dea' }] });
// A Q in a line of text, the way the app writes the names of Qs.
const Qm = () => _jsx(QMark, { weight: "regular" });
export const SCREENS = [
    {
        id: 'backlog-today', page: 'account', title: 'Bring your backlog, today',
        scenario: 'Sign-up step 2 as it is on main: small Q on the left, 2 of 2 on the right.',
        render: () => _jsx(Page, { page: "account", list: false, children: _jsx(BacklogStep, { onDone: noop }) }),
    },
    {
        id: 'backlog-centred', page: 'account', title: 'Bring your backlog, Q centred',
        scenario: 'Sign-up step 2 with the Q centred like the Welcome step, and the step count under it.',
        render: () => _jsx(BacklogCentred, {}),
    },
    {
        id: 'onboarding', page: 'account', title: 'Welcome (the real first-run screen)',
        scenario: 'The live Onboarding component, now with the Q centred over the welcome like the sign-in and invite screens.',
        render: () => _jsx(Page, { page: "account", list: false, children: _jsx(Onboarding, { initial: { first: '', last: '' }, onDone: noop }) }),
    },
    {
        id: 'undo-done', page: 'places', title: 'Undo after Mark done',
        scenario: 'You tap Mark done (twice) on Tartine, the sheet closes, the card leaves Places. A toast lets you take it back for 6 seconds. Same toast for Skip and Delete.',
        render: () => (_jsxs(Page, { page: "places", children: [_jsx(ListHead, { tab: "places", n: 3 }), _jsx(Grid, { children: [sauna, zuni, ramen].map((i) => _jsx(ItemCard, { item: i, onOpen: open }, i.id)) }), _jsx(Toast, { action: "Undo", children: "Tartine Manufactory is done" }), _jsx(Nav, {})] })),
    },
    {
        id: 'pending-cards', page: 'places', title: 'Just added, still reading',
        scenario: 'Something you added a minute ago appears at the front of the list straight away instead of vanishing until Q has read it. A screenshot Q could make nothing of, and a link it could not open, stay visible with what you can do about them.',
        render: () => (_jsxs(Page, { page: "places", children: [_jsx(ListHead, { tab: "places", n: 5 }), _jsxs(Grid, { children: [_jsx(PendingCard, { tab: "places", source: "instagram.com/p/C9xk\u2026", state: "reading", note: "Added just now" }), _jsx(PendingCard, { tab: "places", source: "Screenshot, 7:41 AM", state: "nothing", note: "No place, film, book or event in it" }), _jsx(PendingCard, { tab: "places", source: "resy.com/cities/sf/\u2026", state: "failed", note: "The page wouldn\u2019t open for Q" }), _jsx(ItemCard, { item: tartine, onOpen: open })] }), _jsx(Nav, {})] })),
    },
    {
        id: 'offline-list', page: 'places', title: 'Offline, showing what you had',
        scenario: 'The phone loses signal (subway, Truckee). Instead of an error, Q keeps the last list it loaded and says how old it is. Add still opens and saves on the phone. Changes like Mark done wait until you are back.',
        render: () => (_jsxs(Page, { page: "places", children: [_jsx(ListHead, { tab: "places", n: 4, below: _jsxs(Banner, { icon: "offline", children: ["You\u2019re offline. This is your Q from ", _jsx("b", { className: "font-medium", children: "7:42 AM" }), ". Anything you add waits on this phone."] }) }), _jsx(Grid, { children: [tartine, sauna, zuni, ramen].map((i) => _jsx(ItemCard, { item: i, onOpen: open }, i.id)) }), _jsx(Nav, {})] })),
    },
    {
        id: 'offline-add', page: 'places', title: 'Adding while offline',
        scenario: 'You paste a link with no signal. Today the Add sheet shows an error and keeps the link in the field. Proposed: Q keeps it in a queue on the phone and sends it when you are back online, shown in Recently added as Waiting.',
        render: () => _jsx(AddSheetMock, { msg: _jsxs(_Fragment, { children: [_jsx(Icon, { name: "clock", size: 18 }), _jsxs("span", { children: ["Saved on this phone. It goes to your ", _jsx(Qm, {}), " when you\u2019re back online."] })] }), recent: [['letterboxd.com/film/past-lives', 'Waiting for signal'], ['Tartine morning buns', 'In your Q']] }),
    },
    {
        id: 'already-in-q', page: 'places', title: 'Already in your Q',
        scenario: 'You add a link that is already in your Q, or one Teo already shared in Family. Q says where it is and opens it, instead of a generic "already caught".',
        render: () => _jsx(AddSheetMock, { link: "https://www.tartinebakery.com/manufactory", msg: _jsxs("span", { className: "flex flex-col gap-xs", children: [_jsxs("span", { children: ["Tartine Manufactory is already in your ", _jsx(Qm, {}), ". Teo shared it in Family ", _jsx(Qm, {}), " on Nov 28."] }), _jsx("button", { className: "self-start font-medium underline underline-offset-4", children: "Open it" })] }) }),
    },
    {
        id: 'update-ready', page: 'books', title: 'A new version is ready',
        scenario: 'A new build goes out while the app sits open on the home screen for days. The service worker notices and Q offers a reload at a calm moment, never mid-edit.',
        render: () => (_jsxs(Page, { page: "books", children: [_jsx(ListHead, { tab: "books", n: 2, below: _jsx(Banner, { icon: "update", action: "Reload", children: "A new version of Q is ready." }) }), _jsx(Grid, { children: [item('b1', 'The Overstory', 'books', { kind: 'book' }), item('b2', 'Tomorrow, and Tomorrow, and Tomorrow', 'books', { kind: 'book' })].map((i) => _jsx(ItemCard, { item: i, onOpen: open }, i.id)) }), _jsx(Nav, {})] })),
    },
    {
        id: 'session-expired', page: 'account', title: 'Signed out in the background',
        scenario: 'The session expires or is revoked (signed out on another device, password-less link reused). Today every list shows "Couldn’t load your Q" with the raw API error. Proposed: one screen that knows who you were and gets you back to the same place.',
        render: () => (_jsx(Page, { page: "account", list: false, children: _jsxs("div", { className: "mx-auto flex min-h-[760px] w-full max-w-[420px] flex-col justify-center gap-xl", children: [_jsxs("div", { className: "flex flex-col items-center gap-lg text-center", children: [_jsx(Logo, { size: 72 }), _jsx("h1", { className: "text-[34px] leading-tight font-light tracking-[-0.5px]", children: "Sign in again" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "You were signed out, so Q needs to check it\u2019s you. Your Q is just as you left it." })] }), _jsxs("div", { className: "flex flex-col gap-md", children: [_jsxs("div", { className: pillField, children: [_jsx("span", { className: `${pillInput} flex items-center`, children: "nick@example.com" }), _jsx(GoButton, { label: "Send code", onClick: noop })] }), _jsx("button", { className: "self-center text-sm font-medium text-[var(--label)]", children: "Use a different email" })] })] }) })),
    },
    {
        id: 'share-signed-out', page: 'account', title: 'Shared to Q before signing in',
        scenario: 'Someone installs Q on their home screen, shares a link to it from Safari or Instagram, but has not signed in yet (or signed out). Q keeps the thing, signs them in, and finishes the add.',
        render: () => (_jsx(Page, { page: "account", list: false, children: _jsxs("div", { className: "mx-auto flex min-h-[760px] w-full max-w-[420px] flex-col justify-center gap-xl", children: [_jsxs("div", { className: "flex flex-col items-center gap-lg text-center", children: [_jsx(Logo, { size: 56 }), _jsx("h1", { className: "text-[34px] leading-tight font-light tracking-[-0.5px]", children: "Sign in to add this" })] }), _jsxs("div", { className: `${group} flex-row items-center gap-md p-md`, children: [_jsx("span", { className: "flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-[var(--panel)] text-xl", children: "\u2197" }), _jsxs("span", { className: "flex min-w-0 flex-col", children: [_jsx("span", { className: "truncate font-medium", children: "Past Lives (2023)" }), _jsx("span", { className: "truncate text-sm text-[var(--fg-2)]", children: "letterboxd.com/film/past-lives" })] })] }), _jsxs("div", { className: "flex flex-col gap-md", children: [_jsxs("div", { className: pillField, children: [_jsx("span", { className: `${pillInput} flex items-center text-[var(--fg-2)]`, children: "Your email" }), _jsx(GoButton, { label: "Send code", onClick: noop })] }), _jsx("p", { className: "px-lg text-center text-sm text-[var(--fg-2)]", children: "We\u2019ll hold on to it. Once you\u2019re in, it goes straight to your Q." })] })] }) })),
    },
    {
        id: 'invite-wrong-account', page: 'account', title: 'Invite opened in the wrong account',
        scenario: 'Dea was invited as dea@…, but opens the invite on a laptop signed in as her work address. Today she lands in an empty Q with no Family. Proposed: say whose invite it is and give the two ways forward.',
        render: () => (_jsx(Page, { page: "account", list: false, children: _jsxs("div", { className: "mx-auto flex min-h-[760px] w-full max-w-[420px] flex-col justify-center gap-xl", children: [_jsxs("div", { className: "flex flex-col items-center gap-lg text-center", children: [_jsx(Logo, { size: 56 }), _jsx("h1", { className: "text-[34px] leading-tight font-light tracking-[-0.5px]", children: "This invite is for another email" }), _jsxs("p", { className: "text-[var(--fg-2)]", children: ["Nick invited ", _jsx("b", { className: "font-medium text-[var(--fg)]", children: "dea@example.com" }), " to Family ", _jsx(Qm, {}), ". You\u2019re signed in as ", _jsx("b", { className: "font-medium text-[var(--fg)]", children: "dea@work.example" }), "."] })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("button", { className: bigFull, children: "Sign in as dea@example.com" }), _jsx("button", { className: bigFullOutline, children: "Stay signed in here" })] }), _jsx("p", { className: "px-lg text-center text-sm text-[var(--fg-2)]", children: "To use this account instead, ask Nick to invite dea@work.example." })] }) })),
    },
    {
        id: 'removed-from-q', page: 'account', title: 'Removed from a shared Q',
        scenario: 'The owner removes you, or deletes the Q. The things only shared there quietly disappear from your lists, which looks like a bug. Shared Qs explains it once.',
        render: () => (_jsxs(Page, { page: "account", list: false, children: [_jsx(TopBar, { groups: true }), _jsxs("section", { className: "mx-auto flex w-full max-w-[560px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px]", children: "Shared Qs" }), _jsxs(Banner, { icon: "people", onDismiss: noop, children: ["Sam removed you from ", _jsxs("span", { className: "whitespace-nowrap", children: ["Close friends ", _jsx(Qm, {}), "."] }), " The 12 things shared there have left your lists. Anything you added to your own Q stays."] }), _jsxs(Banner, { icon: "people", onDismiss: noop, children: ["Jo deleted Sam & me ", _jsx(Qm, {}), ". The 1 thing in it stays in Jo\u2019s Q."] }), _jsx("h3", { className: heading, children: "Share what I add with" }), _jsxs("div", { className: group, children: [_jsxs("div", { className: row, children: [_jsxs("span", { children: ["Family ", _jsx(Qm, {})] }), tick] }), _jsx("div", { className: `${row} ${rule}`, children: _jsxs("span", { children: ["Just my ", _jsx(Qm, {})] }) })] })] })] })),
    },
    {
        id: 'owner-leave', page: 'account', title: 'The owner wants to leave',
        scenario: 'Nick owns Family and taps Leave. Today the owner has no Leave row at all. Proposed: pick the next owner from a dropdown and leave, or delete the Q for everyone. Cancel is worded like the other sheets.',
        render: () => _jsx(OwnerLeave, { open: false }),
    },
    {
        id: 'owner-leave-picker', page: 'account', title: 'Picking the next owner',
        scenario: 'The New owner dropdown open: everyone in Family, most active first, with the current pick ticked.',
        render: () => _jsx(OwnerLeave, { open: true }),
    },
    {
        id: 'delete-shared', page: 'places', title: 'Deleting something others have',
        scenario: 'You added Zuni Café and it is in Family. Delete today removes it for Teo and Dea too, without saying so. Proposed: say who has it and offer the gentler choice first.',
        render: () => (_jsxs(Page, { page: "places", list: false, children: [_jsx(DetailTop, { it: { ...zuni, shares: [{ ...family, mine: true, by: 'Nick' }] }, actions: _jsx("button", { className: bigPrimary, children: "Mark done" }) }), _jsx(ConfirmSheet, { title: "Delete Zuni Caf\u00E9?", actions: [
                        { label: 'Take it out of my lists', kind: 'primary' },
                        { label: 'Delete for everyone' },
                        { label: 'Cancel', kind: 'quiet' },
                    ], children: _jsxs("p", { children: ["Teo and Dea have it in Family ", _jsx(Qm, {}), ", with 2 notes. Taking it out of your lists leaves it with them."] }) })] })),
    },
    {
        id: 'past-event', page: 'events', title: 'An event that has passed',
        scenario: 'An event in your to-do list has happened. Rather than sit there as "Past · Nov 8" forever, its detail asks once whether you went, and the list offers to tidy all of them.',
        render: () => (_jsxs(Page, { page: "events", list: false, children: [_jsx(DetailTop, { it: item('e', 'Bonobo at the Greek', 'events', { kind: 'event', address: 'Greek Theatre, Berkeley, CA', expires_at: '2026-11-08' }), byline: "Sat, Nov 8 \u00B7 7:30 PM" }), _jsxs("div", { className: "flex flex-col gap-md rounded-[20px] bg-[var(--panel)] p-lg shadow-inset-subtle", children: [_jsx("p", { className: "text-lg", children: "This was 3 weeks ago. Did you go?" }), _jsxs("div", { className: "flex gap-sm", children: [_jsx("button", { className: bigPrimary, children: "I went" }), _jsx("button", { className: bigSecondary, children: "Missed it" })] }), _jsx("p", { className: "text-sm text-[var(--fg-2)]", children: "I went marks it done. Missed it skips it. Both move it to Activity." })] }), _jsx("p", { className: label, children: "Links" })] })),
    },
    {
        id: 'location-off', page: 'places', title: 'Location is turned off',
        scenario: '"My location now" when the browser or iPhone has location blocked for Q. Today the menu shows a one-line error. Proposed: say exactly where the switch is, and offer the homes instead, right there.',
        render: () => (_jsxs(Page, { page: "places", children: [_jsx(ListHead, { tab: "places", n: 4, pills: _jsxs("div", { className: "seg", "data-open": "", children: [_jsx("span", { children: _jsx("button", { className: "flex h-11 items-center justify-center gap-xs text-base font-medium", children: "25 miles" }) }), _jsxs("span", { children: [_jsxs("button", { "aria-expanded": "true", className: "flex h-11 items-center justify-center gap-xs text-base font-medium", children: [_jsx("span", { className: "font-normal text-[var(--fg-2)]", children: "of" }), " here"] }), _jsxs("div", { className: "menu-panel absolute inset-x-0 top-full z-20 flex flex-col rounded-b-[22px] p-sm", children: [['My nearest home', 'San Francisco', 'Truckee'].map((o) => _jsx("button", { className: "flex h-11 items-center justify-between rounded-[14px] px-md text-left text-base", children: o }, o)), _jsxs("button", { className: "flex h-11 items-center justify-between rounded-[14px] px-md text-left text-base text-[var(--fg-2)]", children: ["My location now ", _jsx(Icon, { name: "lock", size: 18 })] }), _jsx("div", { className: "divider" }), _jsxs("div", { className: "flex flex-col gap-xs px-md py-sm text-sm leading-relaxed", children: [_jsx("p", { className: "font-medium", children: "Location is off for Q" }), _jsx("p", { className: "text-[var(--fg-2)]", children: "On iPhone: Settings \u203A Privacy & Security \u203A Location Services \u203A Safari Websites \u203A While Using. Then tap My location now again." })] })] })] })] }) }), _jsx(Grid, { children: [tartine, sauna].map((i) => _jsx(ItemCard, { item: i, onOpen: open }, i.id)) }), _jsx(Nav, {})] })),
    },
    {
        id: 'delete-account', page: 'account', title: 'Delete your account',
        scenario: 'Needed before the App Store (Apple requires in-app account deletion) and fair on the web too. At the foot of Account › Profile: Download your Q as a CSV, then Delete account, which spells out what happens to shared things.',
        render: () => (_jsxs(Page, { page: "account", list: false, children: [_jsx(CloseBar, {}), _jsxs("section", { className: "mx-auto flex w-full max-w-[560px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px]", children: "Account" }), _jsx("h3", { className: heading, children: "Your data" }), _jsxs("div", { className: group, children: [_jsxs("button", { className: `${row} text-left`, children: [_jsxs("span", { children: ["Download your ", _jsx(Qm, {})] }), _jsx("span", { className: rowAction, children: "CSV" })] }), _jsx("button", { className: `${row} ${rule} text-left`, children: "Delete account" })] })] }), _jsxs(ConfirmSheet, { title: "Delete your Q account?", actions: [
                        { label: 'Delete my account', kind: 'primary' },
                        { label: 'Download a CSV first' },
                        { label: 'Cancel', kind: 'quiet' },
                    ], children: [_jsx("p", { children: "Your Q, your notes, tags, homes and sign-in go for good. 214 things and 1,120 screenshots." }), _jsx("p", { children: "The CSV has one row per thing: title, type, status, tags, notes, links, address and the Qs it\u2019s in." }), _jsxs("p", { children: ["Family ", _jsx(Qm, {}), " passes to Teo. What you shared in Close friends ", _jsx(Qm, {}), " leaves it."] }), _jsx("div", { className: `${pillField} h-14`, children: _jsx("span", { className: `${pillInput} flex items-center text-base text-[var(--fg-2)]`, children: "Type DELETE to confirm" }) })] })] })),
    },
    {
        id: 'long-content', page: 'music', title: 'Long names and small screens',
        scenario: 'A 320 px wide phone (iPhone SE, or Display Zoom) with real-world long titles, a long Q name, emoji and an accented name. Titles wrap, never clip. The shared pill truncates with an ellipsis.',
        render: () => (_jsxs(Page, { page: "music", children: [_jsx(ListHead, { tab: "music", n: 3, pills: _jsx(Pills, { left: "All types", right: "Any distance" }) }), _jsxs(Grid, { children: [_jsx(ItemCard, { item: item('m1', 'Sufjan Stevens — Illinois (Deluxe 20th Anniversary Edition) 🎺', 'music', { kind: 'album', shares: [{ ...family, by: 'Anaïs-Margaux', group: 'Weekend ski crew & the Tahoe house' }] }), onOpen: open }), _jsx(ItemCard, { item: item('m2', 'Björk', 'music', { kind: 'artist' }), onOpen: open }), _jsx(ItemCard, { item: item('m3', 'Floating Points, Pharoah Sanders & The London Symphony Orchestra – Promises', 'music', { kind: 'album' }), onOpen: open })] }), _jsx(Nav, {})] })),
    },
];
// Leaving a shared Q you own: pick who looks after it next, or delete it for everyone.
const members = [['Teo', '12 things'], ['Dea', '9 things'], ['Sam', '3 things'], ['Priya', '1 thing']];
function OwnerLeave({ open }) {
    const caret = _jsx("svg", { width: "14", height: "14", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true", className: open ? 'rotate-180' : '', children: _jsx("path", { d: "M3 4.5l3 3 3-3", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }) });
    const menu = 'bg-[color-mix(in_srgb,var(--ground)_62%,black)]';
    return (_jsxs(Page, { page: "account", list: false, children: [_jsx(TopBar, { groups: true }), _jsxs("section", { className: "mx-auto flex w-full max-w-[560px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px]", children: "Shared Qs" }), _jsxs("div", { className: "flex items-baseline justify-between px-lg", children: [_jsxs("h3", { className: "text-[22px] font-light", children: ["Family ", _jsx(Qm, {})] }), _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: "25 things" })] })] }), _jsxs(ConfirmSheet, { title: _jsxs(_Fragment, { children: ["Before you leave Family ", _jsx(Qm, {})] }), actions: [
                    { label: 'Make Teo the owner and leave', kind: 'primary' },
                    { label: 'Delete Family Q for everyone' },
                    { label: 'Cancel', kind: 'quiet' },
                ], children: [_jsx("p", { children: "You own it, so someone needs to look after it. The new owner can invite and remove people." }), _jsxs("div", { className: "relative", children: [_jsxs("button", { "aria-expanded": open, "aria-haspopup": "listbox", className: `flex h-14 w-full items-center justify-between px-lg text-[var(--fg)] ${open ? `${menu} rounded-t-[28px]` : 'rounded-full bg-[var(--panel)] shadow-inset-subtle'}`, children: [_jsx("span", { className: "text-[var(--fg-2)]", children: "New owner" }), _jsxs("span", { className: "flex items-center gap-sm text-lg font-medium", children: ["Teo ", caret] })] }), open && (_jsx("div", { role: "listbox", "aria-label": "New owner", className: `absolute inset-x-0 top-full z-10 flex flex-col rounded-b-[28px] p-sm shadow-[0_18px_30px_-8px_rgba(0,0,0,.45)] ${menu}`, children: members.map(([n, c], i) => (_jsxs("button", { role: "option", "aria-selected": i === 0, className: "flex h-12 items-center justify-between rounded-[16px] px-md text-left text-[var(--fg)]", children: [_jsx("span", { className: "flex flex-col", children: _jsx("span", { className: "text-base", children: n }) }), _jsxs("span", { className: "flex items-center gap-md text-sm text-[var(--fg-2)]", children: [c, i === 0 && tick] })] }, n))) }))] }), _jsx("p", { children: "The 7 things you added there leave it when you go. Everyone else\u2019s stay." })] })] }));
}
// Proposal: step 2 of sign-up with the same centred Q as the Welcome step.
function BacklogCentred() {
    return (_jsx(Page, { page: "account", list: false, children: _jsxs("main", { className: "mx-auto flex min-h-[760px] max-w-[440px] flex-col justify-center gap-xl px-xs", children: [_jsxs("div", { className: "flex flex-col items-center gap-lg text-center", children: [_jsx(Logo, { size: 72 }), _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsx("span", { className: "text-sm tracking-[0.12em] uppercase text-[var(--label)]", children: "Step 2 of 2" }), _jsx("h1", { className: "text-[38px] leading-tight font-light tracking-[-1px]", children: "Bring your backlog" }), _jsxs("p", { className: "text-[var(--fg-2)]", children: ["All those screenshots of places, shows, books and things to buy. Pick up to 500 and ", _jsx(Qm, {}), " files what it finds."] })] })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsxs("button", { className: "flex items-center gap-md rounded-[28px] bg-[var(--panel)] p-md text-left", children: [_jsx("span", { className: "flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--fg)] text-[var(--ground)]", children: _jsxs("svg", { width: "26", height: "26", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("rect", { x: "3", y: "4", width: "18", height: "16", rx: "3" }), _jsx("circle", { cx: "9", cy: "10", r: "1.8" }), _jsx("path", { d: "M21 16l-5-5-9 9" })] }) }), _jsxs("span", { className: "flex flex-col", children: [_jsx("span", { className: "text-lg font-medium", children: "Choose screenshots" }), _jsx("span", { className: "text-sm text-[var(--fg-2)]", children: "Up to 500 now. 30 a day after that." })] })] }), _jsx("p", { className: noteCls, children: "In Photos, open Screenshots, tap Select, then drag across rows to pick lots at once. Screenshots with nothing to file, like texts or receipts, are deleted once they're read." })] }), _jsxs("div", { className: "flex flex-col gap-sm", children: [_jsx("button", { className: bigGhost, children: "Skip for now" }), _jsx("p", { className: "text-center text-sm text-[var(--fg-2)]", children: "You can do this later from Add." })] })] }) }));
}
// The Add sheet, drawn still, with a message and a Recently added list.
function AddSheetMock({ link = '', msg, recent = [] }) {
    const soft = 'bg-[color-mix(in_srgb,var(--ground)_9%,transparent)]';
    return (_jsxs(Page, { page: "places", children: [_jsx(TopBar, {}), _jsxs("div", { className: "fixed inset-0 z-40", children: [_jsx("div", { className: "absolute inset-0 bg-black/40" }), _jsx("div", { className: "absolute inset-x-0 bottom-0 top-[56px] flex flex-col rounded-t-[32px] bg-[var(--fg)] text-[var(--ground)]", children: _jsxs("div", { className: "mx-auto flex w-full max-w-[560px] flex-col gap-lg px-lg pt-md pb-[28px]", children: [_jsx("span", { className: "mx-auto h-[5px] w-10 rounded-full bg-[var(--ground)] opacity-20", "aria-hidden": "true" }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("h2", { className: "text-[34px] leading-tight font-light tracking-[-1px]", children: ["Add to your ", _jsx(QMark, { weight: "light" })] }), _jsx("span", { className: `flex h-11 w-11 items-center justify-center rounded-full ${soft}`, children: _jsx("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" }) }) })] }), _jsxs("div", { className: `flex h-16 items-center gap-xs rounded-full p-[6px] pl-lg ${soft}`, children: [_jsx("span", { className: `min-w-0 flex-1 truncate text-lg ${link ? '' : 'opacity-55'}`, children: link || 'Paste a link' }), _jsx("span", { className: "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--ground)] text-[var(--fg)]", children: _jsx("svg", { width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", children: _jsx("path", { d: "M5 12h13M13 6l6 6-6 6", stroke: "currentColor", strokeWidth: "2.4", strokeLinecap: "round", strokeLinejoin: "round" }) }) })] }), _jsx("p", { role: "status", className: "flex items-start gap-sm rounded-[20px] bg-[var(--ground)] px-lg py-md text-[var(--fg)]", children: msg }), recent.length > 0 && (_jsxs("div", { className: "flex flex-col gap-xs pt-sm", children: [_jsx("h3", { className: "text-sm font-medium opacity-70", children: "Recently added" }), _jsx("ul", { className: "flex flex-col", children: recent.map(([t, s], i) => (_jsxs("li", { className: `flex items-center gap-md py-sm ${i ? 'border-t border-[color-mix(in_srgb,var(--ground)_12%,transparent)]' : ''}`, children: [_jsx("span", { className: `flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${soft}`, children: "\u2197" }), _jsx("span", { className: "min-w-0 flex-1 truncate", children: t }), _jsx("span", { className: "shrink-0 text-sm opacity-70", children: s })] }, t))) })] }))] }) })] })] }));
}
