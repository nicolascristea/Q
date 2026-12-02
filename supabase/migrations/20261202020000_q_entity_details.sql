-- Details: per-type facts filled by lookups after a catch is read (Dec 2 enrichment test).
-- One jsonb object per item, keyed by field, e.g.
--   places: {"hours": "We-Sa 17:00-21:00", "cuisine": "french; californian", "neighborhood": "Dogpatch", "website": "...", "phone": "..."}
--   books:  {"pages": 310, "isbn13": "978...", "isbn10": "..."}
--   film:   {"runtime_min": 103, "seasons": 1, "letterboxd": "the-vanishing", "streaming": [{"provider": "Netflix", "type": "flatrate"}]}
--   music:  {"album": "Dummy", "apple_music": "https://music.apple.com/..."}
--   recipe: {"total_min": 65, "servings": "4", "ingredients": ["..."]}
--   product: {"price": "284.89 USD", "in_stock": true}
-- details_source records where each field came from (osm, openlibrary, wikidata, tmdb, itunes, page), so nothing is guessed.
-- details_checked_at drives rechecks (hours and prices go stale).
alter table catch.entities
  add column if not exists details jsonb not null default '{}'::jsonb,
  add column if not exists details_source jsonb not null default '{}'::jsonb,
  add column if not exists details_checked_at timestamptz;
