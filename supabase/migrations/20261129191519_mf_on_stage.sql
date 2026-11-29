-- Miss sur scène : pendant le live, la régie indique quelles Miss défilent. Elles passent en tête de la grille
-- de notation de tous les joueurs. Écriture réservée aux admins (politique mf_show_admin existante).
alter table public.mf_show add column on_stage text[] not null default '{}';

create or replace function mf_private.show_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not (mf_private.valid_ids(new.top12) and mf_private.valid_ids(new.top5) and mf_private.valid_ids(new.podium) and mf_private.valid_ids(new.on_stage)) then raise exception 'INVALID_PICK'; end if;
  if mf_private.filled(new.top12) <> cardinality(new.top12) or mf_private.filled(new.top5) <> cardinality(new.top5) or mf_private.filled(new.podium) <> cardinality(new.podium) or mf_private.filled(new.on_stage) <> cardinality(new.on_stage) then raise exception 'INVALID_PICK'; end if;
  if exists (select 1 from unnest(new.top5) x where not x = any(new.top12)) then raise exception 'TOP5_NOT_IN_TOP12'; end if;
  if cardinality(new.podium) = 5 and not (new.podium @> new.top5 and new.top5 @> new.podium) then raise exception 'PODIUM_NOT_TOP5'; end if;
  if new.stage >= 1 and cardinality(new.top12) <> 12 then raise exception 'RESULT_MISSING'; end if;
  if new.stage >= 2 and cardinality(new.top5) <> 5 then raise exception 'RESULT_MISSING'; end if;
  if new.stage >= 3 and cardinality(new.podium) <> 5 then raise exception 'RESULT_MISSING'; end if;
  new.group_name := btrim(new.group_name);
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

revoke all on function mf_private.show_guard() from public, anon;
grant execute on function mf_private.show_guard() to authenticated, service_role;
grant update (on_stage) on public.mf_show to authenticated;
