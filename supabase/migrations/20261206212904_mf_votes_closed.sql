-- Fermer les votes : la régie touche « Fermer les votes » dès que l'annonce commence. Le revote en cours
-- (Top 12, Top 5 ou podium) est alors refusé à tout le monde pendant qu'elle saisit les résultats.
-- Les votes se rouvrent d'eux-mêmes à chaque changement d'étape (publication ou correction) ; la régie peut aussi les rouvrir.
-- Écriture réservée aux admins (politique mf_show_admin existante). Aucune donnée de joueur n'est touchée.
alter table public.mf_show add column votes_closed boolean not null default false;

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
  -- Nouvelle étape, avant le show ou soirée finie : il n'y a plus d'annonce en cours.
  if new.stage is distinct from old.stage or new.stage >= 3 or (new.stage < 0 and now() < new.locks_at) then new.votes_closed := false; end if;
  new.group_name := btrim(new.group_name);
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

-- Revotes du live : comme avant, chaque vote ferme à son annonce ; en plus, plus aucun revote n'est accepté
-- pendant que la régie a fermé les votes.
create or replace function mf_private.live_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  s smallint := mf_private.stage();
  sh public.mf_show%rowtype;
  c12 boolean; c5 boolean; cp boolean;
begin
  select * into sh from public.mf_show;
  if tg_op = 'INSERT' then
    c12 := new.top12 is not null; c5 := cardinality(new.top5) > 0; cp := mf_private.filled(new.podium) > 0;
  else
    c12 := new.top12 is distinct from old.top12; c5 := new.top5 is distinct from old.top5; cp := new.podium is distinct from old.podium;
  end if;
  if sh.votes_closed and (c12 or c5 or cp) then raise exception 'VOTE_CLOSED'; end if;
  if c12 then
    if s > 0 then raise exception 'VOTE_CLOSED'; end if;
    if not mf_private.valid_ids(new.top12) then raise exception 'INVALID_PICK'; end if;
  end if;
  if c5 then
    if s <> 1 then raise exception 'VOTE_CLOSED'; end if;
    if not mf_private.valid_ids(new.top5) or exists (select 1 from unnest(new.top5) x where not x = any(sh.top12)) then raise exception 'INVALID_PICK'; end if;
  end if;
  if cp then
    if s <> 2 then raise exception 'VOTE_CLOSED'; end if;
    if not mf_private.valid_ids(new.podium) or exists (select 1 from unnest(new.podium) x where x is not null and not x = any(sh.top5)) then raise exception 'INVALID_PICK'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

revoke all on function mf_private.show_guard(), mf_private.live_guard() from public, anon;
grant execute on function mf_private.show_guard(), mf_private.live_guard() to authenticated, service_role;
grant update (votes_closed) on public.mf_show to authenticated;
