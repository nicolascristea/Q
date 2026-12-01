-- Food, Apps and Tips tabs (Dec 1): recipes, tips and games become kinds of their own.
-- Apps reuses website/app/tool; Tips and Apps filter on the existing topics array, like Products. No new column.
alter table catch.entities drop constraint entities_kind_check,
  add constraint entities_kind_check check (kind in ('film','tv','game','track','album','artist','podcast','book','place','deal','website','app','tool','video','article','recipe','tip','design','product','event','style','other'));

-- Each person's own tab order, left to right (tab ids). Null = the default order; tabs missing from it are added at the end.
alter table catch.members add column if not exists tab_order text[];
