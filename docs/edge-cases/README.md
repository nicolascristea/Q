# Q edge cases: proposals

Sixteen situations the redesign (PRs 33 and 34) doesn't cover yet, drawn in the same style. These are **mocks for review**: nothing here is wired into the app. Open them in dev at `/mock.html` (a list) or `/mock.html?s=<id>` (one screen at phone size). The production build only bundles `index.html`, so the mocks never ship.

New pieces that would carry over into the app as they are:

- `Toast`: a note above the Add/Search shape, inverted colours, one action (Undo, Reload). Main now has a text-only `useToast` in `ui.tsx`; building this means giving that one an action rather than adding a second toast.
- `Banner`: one quiet line in the panel colour for app state (offline, new version, a change to a shared Q).
- `PendingCard`: a card for something just added that Q is still reading, or couldn't read.
- `ConfirmSheet`: a short bottom sheet for choices that touch other people or can't be undone. The safe choice is always last.

![All of them](00-overview.png)

## Built in this PR (Dec 1)

Nick said go ahead with the first round and the database work. These now run in the real app, checked end to end against a stand-in Q API (screenshots in `built/`):

- **Undo** after Mark done, Skip and Delete (a 6-second toast). Mark done is one tap now that it can be undone. Undoing Delete re-shares it to the Qs it was in.
- **Gentler delete**: deleting something you shared asks first: take it out of my lists, delete for everyone, or cancel.
- **Sign in again** when the session dies in the background, with the email filled in and the same screen after.
- **Just added** things lead the list until Q has read them; failures offer Try again and Remove.
- **Offline**: each tab keeps its last list, a banner says how old it is, links added offline wait on the phone, and the service worker keeps the app so it opens with no signal.
- **Removed from a shared Q**: a notice on Shared Qs, shown once (new table `catch.group_events`).
- **Your data** on Account › Profile: Download your Q as a CSV, and Delete account.

The new Q API routes are in `supabase/functions/q-api` but **not deployed**: they go live with this PR, so the app and the API change together.

| # | Screen | On main (Dec 1, after PRs 36 to 44) | Scenario | What building it needs |
| --- | --- | --- | --- | --- |
| 1 | [Undo after Mark done](01-undo-done.png) | **Built in this PR** ([screenshot](built/undo-toast.png)). | The card leaves the list; a toast lets you take it back for 6 seconds. Same for Skip and Delete. | Web only for done and skip (status back to `to_do`). Undoing Delete needs a soft delete or a restore route in the Q API. |
| 2 | [Just added, still reading](02-pending-cards.png) | **Built in this PR** ([screenshot](built/pending.png)). | What you added shows at the front of the list straight away, instead of vanishing until Catch has read it. Failures stay visible with Try again or Remove. | Web reads the captures the Add sheet already lists. A retry route and a remove route for captures in the Q API. |
| 3 | [Offline, showing what you had](03-offline-list.png) | **Built in this PR** ([screenshot](built/offline.png)). | No signal: keep the last list and say how old it is, instead of "You're offline". | Web only: keep the last `/pile` response per tab (service worker cache or IndexedDB). |
| 4 | [Adding while offline](04-offline-add.png) | **Built in this PR** ([screenshot](built/offline.png)). | A pasted link waits on the phone and goes when you're back. | Web only: an IndexedDB queue, flushed on `online` and on next open. |
| 5 | [Already in your Q](05-already-in-q.png) | Not yet. Add counts duplicates but doesn't say where they are. | Adding a duplicate says where it is and who shared it, with Open. | Q API: `already_caught` should return the item id and the share that has it. |
| 6 | [A new version is ready](06-update-ready.png) | Not yet. | The home-screen app stays open for days; offer a reload when a new build is out. | Web only: compare the deployed build id, or a waiting service worker. |
| 7 | [Signed out in the background](07-session-expired.png) | **Built in this PR** ([screenshot](built/signin-again.png)). | Today a dead session shows "Couldn't load your Q" with the raw API error on every list. One screen instead, with the email filled in. | Web only: treat a 401 from the Q API as signed out and remember the view to come back to. |
| 8 | [Shared to Q before signing in](08-share-signed-out.png) | Not yet. | Share to Q from another app while signed out: keep the thing, sign in, finish the add. | Web only: the service worker already parks the share; SignIn shows it and the Add sheet picks it up after. |
| 9 | [Invite opened in the wrong account](09-invite-wrong-account.png) | Partly. Sign-in asks for the address the invite went to, but a mismatch isn't caught. | The invite was for another email than the one signed in. | Q API: the invite route returns the invited email (masked) when it doesn't match. |
| 10 | [Removed from a shared Q](10-removed-from-q.png) | **Built in this PR** ([screenshot](built/notice.png)). | Things disappear when you're removed or a Q is deleted. Shared Qs says why, once. | Schema: a small log of group events. **Needs Nick's yes.** |
| 11 | [The owner wants to leave](11-owner-leave.png), [picker open](11b-owner-leave-picker.png) | Not yet. | Owners have no Leave today. Pick the next owner from a dropdown and leave, or delete it for everyone (outline button). Cancel matches the other sheets. | Q API: transfer ownership and delete group routes. |
| 12 | [Deleting something others have](12-delete-shared.png) | **Built in this PR** ([screenshot](built/delete-shared.png)). | Delete removes it for the group without saying so. Offer "take it out of my lists" first. | Mostly copy: "take it out of my lists" is today's Skip. The sheet needs who has it and the note count, both already on the item. |
| 13 | [An event that has passed](13-past-event.png) | Mostly. Past events now wait behind a toggle at the foot of Events (PR 41). The "did you go?" prompt isn't built. | Ask once whether you went: I went (done) or Missed it (skip). | Web only. |
| 14 | [Location is turned off](14-location-off.png) | Not yet. Same one-line message. | Say where the iPhone setting is, and keep the homes one tap away. | Web only: the Permissions API tells blocked from not-yet-asked. |
| 15 | [Delete your account](15-delete-account.png) | **Built in this PR** ([screenshot](built/delete-account.png)). | Required for the App Store, fair on the web. Download your Q as a CSV first, say what happens to shared Qs. | Q API and schema: a CSV export route, a delete route, ownership hand-off. **Needs Nick's yes.** |
| 16 | [Long names and small screens](16-long-content.png) | Works on main. | 320 px wide, long titles, emoji, accents, a long Q name. Titles wrap, the shared pill truncates. | Already works; keep it in the test plan. |
