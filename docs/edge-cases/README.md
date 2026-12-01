# Q edge cases: proposals

Sixteen situations the redesign (PRs 33 and 34) doesn't cover yet, drawn in the same style. These are **mocks for review**: nothing here is wired into the app. Open them in dev at `/mock.html` (a list) or `/mock.html?s=<id>` (one screen at phone size). The production build only bundles `index.html`, so the mocks never ship.

New pieces that would carry over into the app as they are:

- `Toast`: a note above the Add/Search shape, inverted colours, one action (Undo, Reload).
- `Banner`: one quiet line in the panel colour for app state (offline, new version, a change to a shared Q).
- `PendingCard`: a card for something just added that Q is still reading, or couldn't read.
- `ConfirmSheet`: a short bottom sheet for choices that touch other people or can't be undone. The safe choice is always last.

![All sixteen](00-overview.png)

| # | Screen | Scenario | What building it needs |
| --- | --- | --- | --- |
| 1 | [Undo after Mark done](01-undo-done.png) | The card leaves the list; a toast lets you take it back for 6 seconds. Same for Skip and Delete. | Web only for done and skip (status back to `to_do`). Undoing Delete needs a soft delete or a restore route in the Q API. |
| 2 | [Just added, still reading](02-pending-cards.png) | What you added shows at the front of the list straight away, instead of vanishing until Catch has read it. Failures stay visible with Try again or Remove. | Web reads the captures the Add sheet already lists. A retry route and a remove route for captures in the Q API. |
| 3 | [Offline, showing what you had](03-offline-list.png) | No signal: keep the last list and say how old it is, instead of "You're offline". | Web only: keep the last `/pile` response per tab (service worker cache or IndexedDB). |
| 4 | [Adding while offline](04-offline-add.png) | A pasted link waits on the phone and goes when you're back. | Web only: an IndexedDB queue, flushed on `online` and on next open. |
| 5 | [Already in your Q](05-already-in-q.png) | Adding a duplicate says where it is and who shared it, with Open. | Q API: `already_caught` should return the item id and the share that has it. |
| 6 | [A new version is ready](06-update-ready.png) | The home-screen app stays open for days; offer a reload when a new build is out. | Web only: compare the deployed build id, or a waiting service worker. |
| 7 | [Signed out in the background](07-session-expired.png) | Today a dead session shows "Couldn't load your Q" with the raw API error on every list. One screen instead, with the email filled in. | Web only: treat a 401 from the Q API as signed out and remember the view to come back to. |
| 8 | [Shared to Q before signing in](08-share-signed-out.png) | Share to Q from another app while signed out: keep the thing, sign in, finish the add. | Web only: the service worker already parks the share; SignIn shows it and the Add sheet picks it up after. |
| 9 | [Invite opened in the wrong account](09-invite-wrong-account.png) | The invite was for another email than the one signed in. | Q API: the invite route returns the invited email (masked) when it doesn't match. |
| 10 | [Removed from a shared Q](10-removed-from-q.png) | Things disappear when you're removed or a Q is deleted. Shared Qs says why, once. | Schema: a small log of group events. **Needs Nick's yes.** |
| 11 | [The owner wants to leave](11-owner-leave.png) | Owners have no Leave today. Hand it on, or delete it for everyone. | Q API: transfer ownership and delete group routes. |
| 12 | [Deleting something others have](12-delete-shared.png) | Delete removes it for the group without saying so. Offer "take it out of my lists" first. | Mostly copy: "take it out of my lists" is today's Skip. The sheet needs who has it and the note count, both already on the item. |
| 13 | [An event that has passed](13-past-event.png) | Ask once whether you went: I went (done) or Missed it (skip). | Web only. |
| 14 | [Location is turned off](14-location-off.png) | Say where the iPhone setting is, and keep the homes one tap away. | Web only: the Permissions API tells blocked from not-yet-asked. |
| 15 | [Delete your account](15-delete-account.png) | Required for the App Store, fair on the web. Download first, say what happens to shared Qs. | Q API and schema: export and delete routes, ownership hand-off. **Needs Nick's yes.** |
| 16 | [Long names and small screens](16-long-content.png) | 320 px wide, long titles, emoji, accents, a long Q name. Titles wrap, the shared pill truncates. | Already works; keep it in the test plan. |
