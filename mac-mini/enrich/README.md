# Lookup step (Mac mini)

Fills `catch.entities.details` with facts from free sources after the daily run reads new screenshots:
places and events (OpenStreetMap), films and TV (TMDB, Wikidata, TVmaze), books (Open Library),
music (iTunes, Mixcloud, SoundCloud), and recipes, products and events with a real page (the page's schema.org data).
Ids are checked against TMDB, so a guessed IMDb id gets corrected instead of stored.

Files go in `~/catch` next to `run-catch.sh`:

- `lookup.sh`: the only way the step reaches the internet; one subcommand per source. Holds the TMDB token use.
- `enrich-prompt.md`: what to look up per kind, and the rule that every id, link and fact comes from a lookup.
- `run-enrich.sh [N]`: runs Claude Code on the next N unchecked items (default 40) and logs to `~/catch/logs/`.

Needs `TMDB_TOKEN` in `~/.catch/env` (TMDB "API Read Access Token"). Without it, films and TV are skipped.

Test by hand first: `~/catch/run-enrich.sh 5`, then check
`select title, details, details_source from catch.entities where details_checked_at is not null order by details_checked_at desc limit 5;`

Music links: the step writes Apple Music, Mixcloud and SoundCloud links into `catch.entities.links`, which the item
page already shows. A DJ set or radio show with no Apple Music match gets a Mixcloud search; SoundCloud only checks a
link you pasted, because its search needs a registered app. Q's item page shows SoundCloud and Mixcloud searches for
any music item that has no link yet.
