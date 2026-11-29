-- Q migration 005: share everything with a group by default, with a per-item opt-out.
-- Scope: the catch schema only. Additive.

-- 1. The group a member's catches go to automatically (null = keep them to yourself).
alter table catch.members add column share_group_id uuid references catch.groups(id) on delete set null;

-- 2. Per-item opt-out: true once you take an item back from your group, so later sightings don't share it again.
alter table catch.user_items add column private boolean not null default false;

-- 3. Extend sighting_to_pile (004): after an entity lands in someone's pile, share it with their default group,
--    unless they marked it private or have left the group.
create or replace function catch.sighting_to_pile() returns trigger language plpgsql security definer set search_path = catch, public as $$
begin
  if new.entity_id is not null then
    insert into catch.user_items (user_id, entity_id)
      select owner_id, new.entity_id from catch.captures where id = new.capture_id and owner_id is not null
      union
      select user_id, new.entity_id from catch.capture_senders where capture_id = new.capture_id
      on conflict (user_id, entity_id) do nothing;

    insert into catch.group_shares (group_id, entity_id, shared_by)
      select m.share_group_id, new.entity_id, m.user_id
      from catch.members m
      join catch.group_members gm on gm.group_id = m.share_group_id and gm.user_id = m.user_id
      join catch.user_items ui on ui.user_id = m.user_id and ui.entity_id = new.entity_id and not ui.private
      where m.share_group_id is not null
        and m.user_id in (select owner_id from catch.captures where id = new.capture_id
                          union select user_id from catch.capture_senders where capture_id = new.capture_id)
      on conflict (group_id, entity_id, shared_by) do nothing;
  end if;
  return new;
end $$;
revoke all on function catch.sighting_to_pile() from public, anon, authenticated;

-- Rollback: restore sighting_to_pile from 004; drop user_items.private; drop members.share_group_id.
