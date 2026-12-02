
## Design Library routing (Nick's accounts only)

Applies only to captures whose `owner_id` is `88386bae-a646-47cf-859d-931598301a08` (nicolascristea@) or `959213fa-40c0-4d16-9de9-4a956cccac6d` (selflux@). Everyone else's catches are filed as usual and never routed.

**Hashtags in the capture's `note` decide first.** Read the note before anything else.
- `#q` anywhere: file it in Q as usual and never route it, even if it looks like inspiration.
- `#lib` or `#library`: route it; pick the category from the table below.
- `#poster`, `#art`, `#web`, `#motion`, `#photo`, `#ref`: route it with that category (`#web` = website, `#motion` = motion-graphics, `#ref` = reference).
- Any other `#word` is an extra library tag. Never put hashtags in a title.
A routed capture is still filed as one entity with kind `design`, intent `inspire` and the right subtype, then marked `queued` (below).

**No hashtag: decide yourself.** Route it when the image itself is the thing Nick saved: a poster, print, artwork, illustration, type specimen, site design or motion still, with nothing to act on (no place to visit, event to attend, product to buy, recipe, or article to read).
- A clear poster or artwork (subtype poster, typography, illustration): status `queued`.
- Branding, packaging, architecture, interiors, objects, photography, websites, or anything you are unsure of: status `suggested`. It stays in Q and Nick decides with one tap.
- An exhibition, a shop, a talk or a product: not routed. Those are things to do.

| Subtype | category |
| --- | --- |
| poster, typography | poster |
| illustration, generative art | art |
| interface, website | website |
| video, animation | motion-graphics |
| photography | photo |
| anything else | reference |

Mark it with one statement per entity, after the entity and its sighting are written. Only set this once; never overwrite an existing `library` value:

```sql
update catch.entities
set details = coalesce(details, '{}'::jsonb) || jsonb_build_object('library', jsonb_build_object(
      'status', 'queued',            -- or 'suggested'
      'category', 'poster',          -- poster | art | website | motion-graphics | photo | reference
      'by', '<capture owner_id>',
      'at', now(),
      'via', 'email-hashtag',        -- 'hashtag' for a note from the app or Shortcut, 'auto' when you decided
      'tags', '["swiss"]'::jsonb))   -- the extra #words, or '[]'
where id = '<entity id>' and design_library_id is null and not (coalesce(details, '{}'::jsonb) ? 'library');
```

`queued` items leave Nick's lists straight away; the library step (`~/catch/library/run-library.sh`) files them within 30 minutes.
