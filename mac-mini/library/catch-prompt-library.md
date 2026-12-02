
## Design Library routing (Nick's accounts only)

Applies only to captures whose `owner_id` is `88386bae-a646-47cf-859d-931598301a08` (nicolascristea@) or `959213fa-40c0-4d16-9de9-4a956cccac6d` (selflux@). Everyone else's catches are filed as usual and never routed.

**Hashtags in the capture's `note` decide first.** Read the note before anything else.
- `#q` anywhere: file it in Q as usual and never route it, even if it looks like inspiration.
- `#lib` or `#library`: route it; pick the category from the table below.
- `#poster`, `#art`, `#web`, `#motion`, `#photo`, `#ref`: route it with that category (`#web` = website, `#motion` = motion-graphics, `#ref` = reference).
- Any other `#word` is an extra library tag. Never put hashtags in a title.
A routed capture is still filed as one entity with kind `design`, intent `inspire` and the right subtype (use subtype `still` for a film still), then marked `queued` (below).

**No hashtag: never move it, only suggest.** Nick says what goes to the library with a hashtag. The library is for moodboards, so mark an image `suggested` (it stays in Q with a one-tap Move button) only when it is visual and graphic in nature, not an idea or a thing to do:
- Yes: posters, graphic design, typography, illustration, art and digital art, photography, branding and identity, packaging, websites and interfaces.
- Architecture and interiors only when the image is about space, light or atmosphere (not a listing, a product shot or a how-to).
- Film or TV stills only when they are about colour, light or composition (not a trailer, a review or "watch this").
- No: cars, motorbikes, products to buy, gadgets, recipes, places to visit, events, articles, tips.

| What it is | category |
| --- | --- |
| poster, typography | poster |
| illustration, art, digital or generative art | art |
| website, interface | website |
| video, animation | motion-graphics |
| photography, film still, architecture or interior image | photo |
| branding, packaging, anything else | reference |

Mark it with one statement per entity, after the entity and its sighting are written. Only set this once; never overwrite an existing `library` value:

```sql
update catch.entities
set details = coalesce(details, '{}'::jsonb) || jsonb_build_object('library', jsonb_build_object(
      'status', 'queued',            -- 'queued' only with a hashtag; otherwise 'suggested'
      'category', 'poster',          -- poster | art | website | motion-graphics | photo | reference
      'by', '<capture owner_id>',
      'at', now(),
      'via', 'email-hashtag',        -- 'hashtag' for a note from the app or Shortcut, 'auto' when you decided
      'tags', '["swiss"]'::jsonb))   -- the extra #words, or '[]'
where id = '<entity id>' and design_library_id is null and not (coalesce(details, '{}'::jsonb) ? 'library');
```

`queued` items leave Nick's lists straight away; the library step (`~/catch/library/run-library.sh`) files them within 30 minutes, writing the description, mood and colour tags then. `suggested` items get the same treatment if Nick taps Move, so nothing has to be prepared now.
