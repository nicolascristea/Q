-- Style: a new kind for hair, nail and fashion looks (Dea's backlog, Dec 1). Lands in the Style tab.
-- Article subtypes (recipe, health, mind, howto) need no change: entities.subtype is free text.
alter table catch.entities drop constraint entities_kind_check,
  add constraint entities_kind_check check (kind in ('film','tv','track','album','artist','podcast','book','place','deal','website','app','tool','video','article','design','product','event','style','other'));
