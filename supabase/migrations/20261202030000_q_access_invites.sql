-- Friend invites with access keys, sent by an admin from the Invite friends page.
-- A key lets someone who isn't in a shared Q start their own Q. Each key works once and ends after 30 days.
-- Request access on the sign-in page lands in access_requests for the admin to answer.
-- Read and written only by q-api (RLS on, no policies).
create table catch.access_invites (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,               -- 8 characters, shown as XXXX-XXXX
  email       text not null,
  name        text,
  note        text,
  group_id    uuid references catch.groups (id) on delete set null,  -- also join this shared Q
  invited_by  uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 days',
  sent_at     timestamptz,                         -- last time Q emailed it (null: link copied only)
  used_by     uuid references auth.users (id) on delete set null,
  used_at     timestamptz,
  revoked_at  timestamptz
);
create index access_invites_email on catch.access_invites (lower(email));
alter table catch.access_invites enable row level security;

create table catch.access_requests (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  created_at  timestamptz not null default now(),
  handled_at  timestamptz,                         -- invited or dismissed
  unique (email)
);
alter table catch.access_requests enable row level security;
