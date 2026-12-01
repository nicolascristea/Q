# Food, Apps and Tips tabs (Dec 1)

Articles and Content are replaced by three tabs, and Articles stays as the personal reading pile.

| Tab | Kinds | Filter |
| --- | --- | --- |
| Food | recipe | Type (course: mains, baking, salads, sauces, breakfast, drinks, preserves) |
| Apps | app, tool, website | Topic |
| Tips | tip, video with subtype tutorial | Topic |
| Film & TV | film, tv, game, other videos | Type |
| Articles | article, and anything the daily run can't place | Type |

Shared topic list for Products, Apps and Tips: ai, work, design, dev, health, mind, home, garden, food, car, money, travel, outdoors, local, maps, tech, style.

## Tab order

A pencil after the last tab opens a full-screen list. Drag a tab by its handle (or focus the handle and use the arrow keys), then Save new order; Close cancels. The order is saved on the account (`members.tab_order`, `POST /me/tab-order`) with a copy in the browser, so it works before the API is deployed. Tabs added later appear at the end. The Q logo opens your first tab.

## Rollout order (each step needs Nick's yes)

1. Apply `supabase/migrations/20261201200000_q_food_apps_tips_tab_order.sql` (new kinds, plus `members.tab_order`).
2. Run `refile-items.sql` (92 updates from the item map and Nick's picks, plus three rules for Dea's backlog once its lane finishes).
3. Deploy q-api and merge the web change together, so no item points at a tab the web doesn't know.
4. Update the catch prompt (below) in `~/code/q-catch/mac-mini/catch-prompt.md` and copy it to `~/catch/catch-prompt.md`.
5. Delete in the app: Luffu, the 2026 World Cup tickets item, and the two Champions League highlight reels.

## Catch prompt changes

Add `recipe`, `tip` and `game` to the kinds, and replace the article guidance with:

- **recipe**: a dish or drink to make. `subtype` is the course: mains, baking, salads, sauces, breakfast, drinks, preserves, sides, desserts.
- **tip**: advice or a how-to you'd act on (a prompt technique, a workout, a meeting opener, how to water an avocado tree). `topics` holds one or more of the shared topics. No subtype.
- **app**, **tool** or **website**: software, an app, a site or an online service you'd use. `topics` holds one or more of the shared topics.
- **game**: a video game.
- **article**: an essay, news piece or paper to read for its own sake. It lands in Articles, the personal reading pile.
- A buying guide is a `product`; a list of places is one `place` per place; a recurring deal at a place is an `event`.
