-- Q migration 003 (applied 2026-11-29): several homes per person, and local / road-trip ranges.
-- The single-home columns from 002 are left in place (empty, commented as unused) to avoid a destructive drop.
alter table catch.members
  add column local_miles integer not null default 100 check (local_miles between 1 and 1000),
  add column road_trip_miles integer not null default 450 check (road_trip_miles between 1 and 5000);

comment on column catch.members.home_label is 'Unused: superseded by catch.homes (migration 003).';
comment on column catch.members.home_lat is 'Unused: superseded by catch.homes (migration 003).';
comment on column catch.members.home_lng is 'Unused: superseded by catch.homes (migration 003).';
comment on column catch.members.travel_radius_miles is 'Unused: superseded by local_miles / road_trip_miles (migration 003).';

create table catch.homes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  label      text not null check (char_length(label) between 1 and 60),
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  created_at timestamptz not null default now()
);
create index homes_user_idx on catch.homes(user_id);
alter table catch.homes enable row level security;

alter table catch.entities add column geocoded_by text, add column geocoded_at timestamptz;
