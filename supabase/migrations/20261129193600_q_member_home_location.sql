-- Q web front end, migration 002 (applied 2026-11-29): home location for the Places / Travel split
alter table catch.members
  add column home_label text,                                   -- e.g. "San Francisco"
  add column home_lat double precision check (home_lat between -90 and 90),
  add column home_lng double precision check (home_lng between -180 and 180),
  add column travel_radius_miles integer not null default 100 check (travel_radius_miles between 1 and 5000);
