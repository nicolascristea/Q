-- Notices for things that happen to you in a shared Q while you're away: you were removed from it,
-- or it was deleted. Shared Qs shows each once, then marks it seen. Read and written only by q-api.
create table catch.group_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('removed', 'deleted')),
  group_name text not null,
  actor_name text,
  things int not null default 0,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index group_events_unseen on catch.group_events (user_id) where seen_at is null;
alter table catch.group_events enable row level security;
