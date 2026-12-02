# Design Library step (Mac mini)

Files the catches Nick moves to his Selflux Design Library (`public.design_library`), the same way the first 1,087 posters were filed:
the artwork cut out of the screenshot, a 400 px JPEG thumbnail, a one-line description, 5 to 8 style tags in the library's vocabulary,
size, aspect ratio and orientation. Plan and mocks: https://claude.ai/artifact/NiRfsx6urt21MTPbtr9q6D

How things get queued (`catch.entities.details.library.status = 'queued'`):
- the Move to Design Library button or Select on Art & Design in Q (q-api `POST /items/:id/library`);
- a hashtag in an email subject or note (`#lib`, `#poster`, `#art`, `#web`, `#motion`, `#photo`, `#ref`), read by the catch prompt;
- the catch prompt's own judgement for clear posters and art. Less clear ones are marked `suggested` and wait for a tap.

The step (`run-library.sh`, every 30 minutes via launchd) asks q-api for the queue, crops with `sips`, asks Claude (Read only) for
the description and tags, and posts to `POST /library/:id/done`. q-api writes the bucket and the table; this step holds no Supabase keys.

Files: `library.mjs`, `library-prompt.md`, `run-library.sh`, `com.selflux.q-library.plist`, `catch-prompt-library.md` (appended to
`~/catch/catch-prompt.md`), `install.sh`. Needs `Q_LIBRARY_TOKEN` (a read-write Q key for nicolascristea@) in `~/.catch/env`.
Logs: `~/catch/library/logs/`.
