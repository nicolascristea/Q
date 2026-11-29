-- Q web front end, migration 001 (applied 2026-11-29)
-- Scope: the catch schema only. Nothing in public.* is touched.
-- Additive: no column or table is dropped; entities.list_status stays for the current pipeline.


create extension if not exists pg_trgm with schema extensions;

-- 1. People
create table catch.members (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  display_name     text,
  music_platform   text,
  maps_platform    text,
  book_platform    text,
  is_default_owner boolean not null default false,   -- owner of captures that arrive with no owner (today's pipeline)
  created_at       timestamptz not null default now()
);
create unique index members_one_default_owner on catch.members (is_default_owner) where is_default_owner;

-- 2. Ownership of captures (nullable until Nick's first sign-in claims them, see 8)
alter table catch.captures add column owner_id uuid references auth.users(id);
create index captures_owner_idx on catch.captures(owner_id);

-- 3. Personal pile
create table catch.user_items (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  entity_id      uuid not null references catch.entities(id) on delete cascade,
  list_status    text not null default 'to_do' check (list_status in ('to_do','done','dismissed')),
  tags           text[] not null default '{}',
  notes          text,
  recommended_by text,
  saved_at       timestamptz not null default now(),
  done_at        timestamptz,
  unique (user_id, entity_id)
);
create index user_items_tags_idx on catch.user_items using gin (tags);

-- 4. Groups and sharing
create table catch.groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  owner_id   uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table catch.group_members (
  group_id  uuid references catch.groups(id) on delete cascade,
  user_id   uuid references auth.users(id) on delete cascade,
  role      text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table catch.group_invites (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references catch.groups(id) on delete cascade,
  email      text not null,
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (group_id, email)
);
create table catch.group_shares (
  id        uuid primary key default gen_random_uuid(),
  group_id  uuid not null references catch.groups(id) on delete cascade,
  entity_id uuid not null references catch.entities(id) on delete cascade,
  shared_by uuid not null references auth.users(id),
  note      text check (note is null or char_length(note) <= 1000),
  shared_at timestamptz not null default now(),
  unique (group_id, entity_id, shared_by)
);

-- 5. Agent tokens (hash only)
create table catch.api_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  token_hash   text not null unique,              -- sha256 of the token; the token is shown once
  scope        text not null default 'read' check (scope in ('read','read_write')),
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at   timestamptz
);

-- 6. Art & Design: new kind and intent, plus the Design Library link
alter table catch.entities drop constraint entities_kind_check,
  add constraint entities_kind_check check (kind in ('film','tv','track','album','artist','podcast','book','place','deal','website','app','tool','video','article','design','other'));
alter table catch.entities drop constraint entities_intent_check,
  add constraint entities_intent_check check (intent in ('visit','watch','listen','read','try','buy','learn','inspire'));
alter table catch.entities add column design_library_id uuid;  -- set by Send to Design Library (no FK into public.*)

-- 7. Search
alter table catch.entities add column search tsvector generated always as (
  to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(creator,'') || ' ' || coalesce(address,''))
) stored;
create index entities_search_idx on catch.entities using gin (search);
create index entities_title_trgm on catch.entities using gin (title extensions.gin_trgm_ops);

-- 8. Ownership claim: when the default owner's member row is created, they take every unowned capture and get a pile row per entity
create function catch.claim_unowned() returns trigger language plpgsql security definer set search_path = catch, public as $$
begin
  if new.is_default_owner then
    update catch.captures set owner_id = new.user_id where owner_id is null;
    insert into catch.user_items (user_id, entity_id, list_status)
      select new.user_id, e.id, e.list_status from catch.entities e
      on conflict (user_id, entity_id) do nothing;
  end if;
  return new;
end $$;
create trigger members_claim after insert or update of is_default_owner on catch.members
  for each row execute function catch.claim_unowned();

-- 8b. Keep it working for new captures: unowned captures go to the default owner,
--     and every entity a sighting links to lands in the capture owner's pile.
create function catch.default_capture_owner() returns trigger language plpgsql security definer set search_path = catch, public as $$
begin
  if new.owner_id is null then
    select user_id into new.owner_id from catch.members where is_default_owner limit 1;
  end if;
  return new;
end $$;
create trigger captures_default_owner before insert on catch.captures
  for each row execute function catch.default_capture_owner();

create function catch.sighting_to_pile() returns trigger language plpgsql security definer set search_path = catch, public as $$
declare o uuid;
begin
  if new.entity_id is not null then
    select owner_id into o from catch.captures where id = new.capture_id;
    if o is not null then
      insert into catch.user_items (user_id, entity_id) values (o, new.entity_id)
        on conflict (user_id, entity_id) do nothing;
    end if;
  end if;
  return new;
end $$;
create trigger sightings_to_pile after insert or update of entity_id on catch.sightings
  for each row execute function catch.sighting_to_pile();

revoke all on function catch.claim_unowned(), catch.default_capture_owner(), catch.sighting_to_pile() from public, anon, authenticated;

-- 9. RLS stays on, with no policies: the catch schema is reached only through the Q API Edge Function,
--    which verifies the caller and filters by user_id / group membership. Same posture as today.
alter table catch.members       enable row level security;
alter table catch.user_items    enable row level security;
alter table catch.groups        enable row level security;
alter table catch.group_members enable row level security;
alter table catch.group_invites enable row level security;
alter table catch.group_shares  enable row level security;
alter table catch.api_tokens    enable row level security;


-- Rollback (if needed): drop the new tables, trigger and function; drop captures.owner_id,
-- entities.design_library_id and entities.search; restore the two original check constraints.
