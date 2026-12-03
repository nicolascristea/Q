-- Music links backfill. Run once after this PR merges and the Mac mini has the new lookup files. Needs Nick's yes.
-- Touches only catch.entities.

-- 1. Show the Apple Music links the lookup step already found (21 items on Dec 3) on the item page.
update catch.entities
set links = links || jsonb_build_object('apple_music', details->>'apple_music'), updated_at = now()
where details->>'apple_music' ~ '^https://music\.apple\.com/' and not links ? 'apple_music';

-- 2. Let the next lookup run try the music items that have no link yet (DJ sets, radio shows, pasted SoundCloud
--    and Mixcloud links). 22 items on Dec 3. The run then checks pasted links and searches Mixcloud for the rest.
update catch.entities
set details_checked_at = null, updated_at = now()
where kind in ('track', 'album', 'artist', 'podcast') and list_status <> 'dismissed'
  and not details ? 'apple_music' and not links ?| array['apple_music', 'mixcloud', 'soundcloud'];
