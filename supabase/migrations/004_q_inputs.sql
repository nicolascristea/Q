-- Q migration 004: ways for other people to add catches (Add screen, share sheet, iPhone Shortcut, email-in).
-- Scope: the catch schema only. Additive.

-- 1. New capture sources. 'web' = the Add screen and the home-screen share target; 'shortcut' and 'email' already exist.
alter table catch.captures drop constraint captures_source_check,
  add constraint captures_source_check check (source in ('email','icloud','shortcut','whatsapp','export','share_sheet','web'));

-- 2. A daily cap per person, because queued captures are read on Nick's Claude plan. The owner is not capped (null).
alter table catch.members add column daily_upload_cap int default 30 check (daily_upload_cap is null or daily_upload_cap >= 0);
update catch.members set daily_upload_cap = null where is_default_owner;

-- 3. The same screenshot from two people: image_sha256 is unique, so the second upload reuses the first capture.
--    This table records who else sent it, so its items land in their pile too (see the trigger below).
create table catch.capture_senders (
  capture_id uuid references catch.captures(id) on delete cascade,
  user_id    uuid references auth.users(id) on delete cascade,
  sent_at    timestamptz not null default now(),
  primary key (capture_id, user_id)
);
alter table catch.capture_senders enable row level security;

-- Extend 8b in 001: an entity linked to a capture also lands in the pile of everyone else who sent it.
create or replace function catch.sighting_to_pile() returns trigger language plpgsql security definer set search_path = catch, public as $$
begin
  if new.entity_id is not null then
    insert into catch.user_items (user_id, entity_id)
      select owner_id, new.entity_id from catch.captures where id = new.capture_id and owner_id is not null
      union
      select user_id, new.entity_id from catch.capture_senders where capture_id = new.capture_id
      on conflict (user_id, entity_id) do nothing;
  end if;
  return new;
end $$;
revoke all on function catch.sighting_to_pile() from public, anon, authenticated;

create index captures_owner_day_idx on catch.captures (owner_id, captured_at);

-- Rollback: drop catch.capture_senders and the index; drop members.daily_upload_cap; restore the source check
-- without 'web'; restore sighting_to_pile from 001.
