-- First-run step: people give a first name (and optionally a last name and a home town).
-- display_name stays the name shown on shares ("Shared by Nick") and is set from first_name.
alter table catch.members
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists onboarded_at timestamptz;
