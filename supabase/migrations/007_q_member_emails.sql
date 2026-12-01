-- Extra addresses a member can email Q from (besides their sign-in email), e.g. a work or domain mailbox.
-- Only the Q API reads it (RLS on, no policies, like the rest of catch).
create table if not exists catch.member_emails (
  email text primary key check (email = lower(email)),
  user_id uuid not null references catch.members(user_id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists member_emails_user on catch.member_emails(user_id);
alter table catch.member_emails enable row level security;
