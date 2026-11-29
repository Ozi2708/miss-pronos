-- Miss Pronos : pronos et live de Miss France 2027, entre les joueurs du Grand Prono (Star Ac).
-- Même projet Supabase que la Star Ac : comptes (auth.users) et profils (public.profiles) partagés, en lecture seule.
-- Aucune table de la Star Ac n'est modifiée. Tout ce qui est propre à Miss France est préfixé mf_.
-- Le statut admin est celui de la Star Ac : public.is_admin() (profiles.role = 'admin').
--
-- Étapes de la soirée (mf_show.stage) : -1 avant le show (pronos ouverts), 0 défilés (pronos fermés),
-- 1 Top 12 annoncé, 2 Top 5 annoncé, 3 couronnement. Les pronos ferment aussi d'office à mf_show.locks_at.
-- Les points ne sont pas stockés : l'app les calcule avec le barème commun à partir de mf_board().

create schema if not exists mf_private;
revoke all on schema mf_private from public, anon;
grant usage on schema mf_private to authenticated;

-- ---------- Tables ----------
create table public.mf_candidates (
  id      text primary key check (id ~ '^[a-z]+$'),
  number  smallint not null unique check (number between 1 and 99),
  region  text not null,
  name    text not null,
  age     smallint check (age between 17 and 60),
  ville   text
);

create table public.mf_show (
  id          boolean primary key default true check (id),
  stage       smallint not null default -1 check (stage between -1 and 3),
  locks_at    timestamptz not null default '2026-12-12 21:10:00+01',
  top12       text[] not null default '{}',
  top5        text[] not null default '{}',
  podium      text[] not null default '{}',
  group_name  text not null default 'Les Couronnes' check (char_length(btrim(group_name)) between 2 and 40),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id) on delete set null
);

create table public.mf_players (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  pseudo     text check (pseudo is null or char_length(btrim(pseudo)) between 2 and 24),
  joined_at  timestamptz not null default now()
);

create table public.mf_pronos (
  user_id     uuid primary key default auth.uid() references public.mf_players(user_id) on delete cascade,
  top12       text[] not null default '{}',
  top3        text[] not null default '{NULL,NULL,NULL}',
  updated_at  timestamptz not null default now()
);

create table public.mf_live (
  user_id     uuid primary key default auth.uid() references public.mf_players(user_id) on delete cascade,
  top12       text[],                                   -- null : le revote reprend le prono d'avant-show
  top5        text[] not null default '{}',
  podium      text[] not null default '{NULL,NULL,NULL,NULL,NULL}',
  updated_at  timestamptz not null default now()
);

create table public.mf_notes (
  user_id       uuid not null default auth.uid() references public.mf_players(user_id) on delete cascade,
  candidate_id  text not null references public.mf_candidates(id) on delete cascade,
  scores        jsonb not null default '{}',
  updated_at    timestamptz not null default now(),
  primary key (user_id, candidate_id)
);
create index mf_notes_candidate on public.mf_notes (candidate_id);

create table public.mf_duels (
  user_id     uuid primary key default auth.uid() references public.mf_players(user_id) on delete cascade,
  n           integer not null default 0 check (n >= 0),
  ratings     jsonb not null default '{}' check (jsonb_typeof(ratings) = 'object'),
  counts      jsonb not null default '{}' check (jsonb_typeof(counts) = 'object'),
  updated_at  timestamptz not null default now()
);

-- ---------- Règles (fonctions internes, schéma non exposé) ----------
-- Étape effective : l'heure de fermeture des pronos fait passer aux défilés même si la régie n'a rien touché.
create or replace function mf_private.stage() returns smallint
language sql stable set search_path = '' as $$
  select greatest(s.stage, case when now() >= s.locks_at then 0 else -1 end)::smallint from public.mf_show s;
$$;

create or replace function mf_private.prono_open() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(mf_private.stage() < 0, false);
$$;

-- Identifiants de candidates existants et sans doublon (les cases vides, null, sont permises).
create or replace function mf_private.valid_ids(ids text[]) returns boolean
language sql stable set search_path = '' as $$
  select ids is null or (
    (select count(*) from unnest(ids) x where x is not null)
      = (select count(distinct x) from unnest(ids) x join public.mf_candidates c on c.id = x)
  );
$$;

create or replace function mf_private.filled(ids text[]) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::int from unnest(coalesce(ids, '{}')) x where x is not null;
$$;

-- Notes : critères connus, couronnes de 1 à 5.
create or replace function mf_private.valid_scores(s jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(s) = 'object' and not exists (
    select 1 from jsonb_each(s) e
    where e.key not in ('beaute', 'charisme', 'prestance', 'elocution', 'valeurs', 'repartie')
       or jsonb_typeof(e.value) <> 'number'
       or (e.value #>> '{}')::numeric not in (1, 2, 3, 4, 5)
  );
$$;

alter table public.mf_notes add constraint mf_notes_scores_valid check (mf_private.valid_scores(scores));
alter table public.mf_pronos add constraint mf_pronos_shape check (cardinality(top12) <= 12 and cardinality(top3) = 3);
alter table public.mf_live add constraint mf_live_shape check ((top12 is null or cardinality(top12) <= 12) and cardinality(top5) <= 5 and cardinality(podium) = 5);
alter table public.mf_show add constraint mf_show_shape check (cardinality(top12) in (0, 12) and cardinality(top5) in (0, 5) and cardinality(podium) in (0, 5));

-- Pronos d'avant-show : modifiables jusqu'à la fermeture, Top 3 choisi parmi son Top 12.
create or replace function mf_private.prono_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not mf_private.prono_open() then raise exception 'PRONOS_CLOSED'; end if;
  if not mf_private.valid_ids(new.top12) or not mf_private.valid_ids(new.top3) then raise exception 'INVALID_PICK'; end if;
  if exists (select 1 from unnest(new.top3) x where x is not null and not x = any(new.top12)) then raise exception 'TOP3_NOT_IN_TOP12'; end if;
  new.updated_at := now();
  return new;
end $$;

-- Revotes du live : le Top 12 jusqu'à son annonce, le Top 5 (parmi les 12 officielles) jusqu'à la sienne,
-- le podium (parmi les 5 finalistes) jusqu'au couronnement. Seul ce qui change est contrôlé.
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

-- Résultats officiels (régie) : cohérents entre eux et avec l'étape publiée.
create or replace function mf_private.show_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not (mf_private.valid_ids(new.top12) and mf_private.valid_ids(new.top5) and mf_private.valid_ids(new.podium)) then raise exception 'INVALID_PICK'; end if;
  if mf_private.filled(new.top12) <> cardinality(new.top12) or mf_private.filled(new.top5) <> cardinality(new.top5) or mf_private.filled(new.podium) <> cardinality(new.podium) then raise exception 'INVALID_PICK'; end if;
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

create or replace function mf_private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger mf_pronos_guard before insert or update on public.mf_pronos for each row execute function mf_private.prono_guard();
create trigger mf_live_guard   before insert or update on public.mf_live   for each row execute function mf_private.live_guard();
create trigger mf_show_guard   before update on public.mf_show             for each row execute function mf_private.show_guard();
create trigger mf_notes_touch  before update on public.mf_notes            for each row execute function mf_private.touch();
create trigger mf_duels_touch  before update on public.mf_duels            for each row execute function mf_private.touch();

revoke all on all functions in schema mf_private from public, anon;
grant execute on all functions in schema mf_private to authenticated, service_role;
grant usage on schema mf_private to service_role;

-- ---------- Le tableau du groupe ----------
-- Tous les joueurs, avec leurs choix seulement quand ils ne peuvent plus servir à copier :
-- pronos après leur fermeture, chaque revote après l'annonce qui le clôt. Les siens sont toujours complets.
-- Notes : moyenne par joueur et par Miss, jamais le détail des autres.
create or replace function public.mf_board() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  s smallint := mf_private.stage();
begin
  if me is null then raise exception 'AUTH_REQUIRED'; end if;
  return jsonb_build_object(
    'stage', s,
    'now', now(),
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pl.user_id,
        'me', pl.user_id = me,
        'name', coalesce(pr.pseudo, pl.pseudo, 'Joueur'),
        'avatar', pr.avatar_url,
        'joinedAt', pl.joined_at,
        'now', jsonb_build_object(
          'top12', coalesce(cardinality(p.top12), 0),
          'top3', mf_private.filled(p.top3),
          'live12', coalesce(cardinality(coalesce(l.top12, p.top12)), 0),
          'live5', coalesce(cardinality(l.top5), 0),
          'podium', mf_private.filled(l.podium)),
        'prono', case when pl.user_id = me or s >= 0 then jsonb_build_object(
          'top12', to_jsonb(coalesce(p.top12, '{}')),
          'top3', to_jsonb(coalesce(p.top3, '{NULL,NULL,NULL}'))) end,
        'live', jsonb_build_object(
          'top12', case when pl.user_id = me or s >= 1 then to_jsonb(coalesce(l.top12, p.top12, '{}')) end,
          'top5', case when pl.user_id = me or s >= 2 then to_jsonb(coalesce(l.top5, '{}')) end,
          'podium', case when pl.user_id = me or s >= 3 then to_jsonb(coalesce(l.podium, '{NULL,NULL,NULL,NULL,NULL}')) end),
        'juryAvg', (select round(avg((v.value #>> '{}')::numeric), 2) from public.mf_notes n, jsonb_each(n.scores) v where n.user_id = pl.user_id),
        'rated', (select count(*) from public.mf_notes n where n.user_id = pl.user_id and n.scores <> '{}')
      ) order by pl.joined_at)
      from public.mf_players pl
      left join public.profiles pr on pr.id = pl.user_id
      left join public.mf_pronos p on p.user_id = pl.user_id
      left join public.mf_live l on l.user_id = pl.user_id
    ), '[]'),
    'notes', coalesce((
      select jsonb_object_agg(x.candidate_id, jsonb_build_object('avg', x.avg, 'n', x.n))
      from (
        select n.candidate_id, round(avg((v.value #>> '{}')::numeric), 2) as avg, count(distinct n.user_id) as n
        from public.mf_notes n, jsonb_each(n.scores) v
        group by n.candidate_id
      ) x
    ), '{}')
  );
end $$;
revoke all on function public.mf_board() from public, anon;
grant execute on function public.mf_board() to authenticated;

-- ---------- RLS ----------
alter table public.mf_candidates enable row level security;
alter table public.mf_show       enable row level security;
alter table public.mf_players    enable row level security;
alter table public.mf_pronos     enable row level security;
alter table public.mf_live       enable row level security;
alter table public.mf_notes      enable row level security;
alter table public.mf_duels      enable row level security;

create policy mf_candidates_read on public.mf_candidates for select to authenticated using (true);

create policy mf_show_read  on public.mf_show for select to authenticated using (true);
create policy mf_show_admin on public.mf_show for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy mf_players_own_read   on public.mf_players for select to authenticated using (user_id = (select auth.uid()));
create policy mf_players_own_insert on public.mf_players for insert to authenticated with check (user_id = (select auth.uid()));
create policy mf_players_own_update on public.mf_players for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy mf_players_own_delete on public.mf_players for delete to authenticated using (user_id = (select auth.uid()));

create policy mf_pronos_own_read   on public.mf_pronos for select to authenticated using (user_id = (select auth.uid()));
create policy mf_pronos_own_insert on public.mf_pronos for insert to authenticated with check (user_id = (select auth.uid()));
create policy mf_pronos_own_update on public.mf_pronos for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy mf_live_own_read   on public.mf_live for select to authenticated using (user_id = (select auth.uid()));
create policy mf_live_own_insert on public.mf_live for insert to authenticated with check (user_id = (select auth.uid()));
create policy mf_live_own_update on public.mf_live for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy mf_notes_own_read   on public.mf_notes for select to authenticated using (user_id = (select auth.uid()));
create policy mf_notes_own_insert on public.mf_notes for insert to authenticated with check (user_id = (select auth.uid()));
create policy mf_notes_own_update on public.mf_notes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy mf_notes_own_delete on public.mf_notes for delete to authenticated using (user_id = (select auth.uid()));

create policy mf_duels_own_read   on public.mf_duels for select to authenticated using (user_id = (select auth.uid()));
create policy mf_duels_own_insert on public.mf_duels for insert to authenticated with check (user_id = (select auth.uid()));
create policy mf_duels_own_update on public.mf_duels for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Accès par l'API : rien pour les visiteurs non connectés, le strict nécessaire pour les joueurs (la RLS fait le reste).
revoke all on public.mf_candidates, public.mf_show, public.mf_players, public.mf_pronos, public.mf_live, public.mf_notes, public.mf_duels from anon, authenticated;
grant select on public.mf_candidates to authenticated;
grant select, update (stage, locks_at, top12, top5, podium, group_name) on public.mf_show to authenticated;
-- user_id figure dans les droits de mise à jour pour les upserts de l'app ; la RLS (with check) interdit d'en changer.
grant select, insert, delete on public.mf_players to authenticated;
grant update (user_id, pseudo) on public.mf_players to authenticated;
grant select, insert on public.mf_pronos, public.mf_live, public.mf_duels to authenticated;
grant update (user_id, top12, top3) on public.mf_pronos to authenticated;
grant update (user_id, top12, top5, podium) on public.mf_live to authenticated;
grant update (user_id, n, ratings, counts) on public.mf_duels to authenticated;
grant select, insert, delete on public.mf_notes to authenticated;
grant update (user_id, candidate_id, scores) on public.mf_notes to authenticated;

-- La soirée en direct : chaque annonce de la régie arrive tout de suite sur les téléphones.
insert into public.mf_show default values on conflict do nothing;
alter publication supabase_realtime add table public.mf_show;
