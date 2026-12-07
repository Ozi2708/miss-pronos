-- Ligues : des classements entre proches. Chaque joueur garde ses pronos, ses revotes et ses notes ;
-- une ligue choisit seulement avec qui on se compare. Tout le monde peut en créer, on y entre avec un code
-- (ou le lien /rejoindre/CODE). Rôles : owner (crée, gère tout), admin (renomme, change le code, retire des membres),
-- member. Toutes les écritures passent par les fonctions ci-dessous, qui vérifient les droits.
-- Aucune table de la Star Ac n'est touchée (ses ligues restent les siennes).

create table public.mf_leagues (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 40 and name = btrim(name)),
  code       text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.mf_league_members (
  league_id uuid not null references public.mf_leagues(id) on delete cascade,
  user_id   uuid not null references public.mf_players(user_id) on delete cascade,
  role      text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);
create index mf_league_members_user_idx on public.mf_league_members (user_id);
create unique index mf_league_members_one_owner on public.mf_league_members (league_id) where role = 'owner';
create index mf_leagues_created_by_idx on public.mf_leagues (created_by);

-- ---------- Outils internes ----------
-- Code d'invitation : 6 caractères sans 0/O ni 1/I, tirés au hasard (octets de gen_random_uuid).
create or replace function mf_private.new_league_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea; c text; i int;
begin
  loop
    b := uuid_send(gen_random_uuid()); c := '';
    for i in 0..5 loop c := c || substr(a, 1 + get_byte(b, i) % 32, 1); end loop;
    exit when not exists (select 1 from public.mf_leagues where code = c);
  end loop;
  return c;
end $$;

create or replace function mf_private.my_leagues() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select league_id from public.mf_league_members where user_id = auth.uid()
$$;

create or replace function mf_private.league_role(p_league uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.mf_league_members where league_id = p_league and user_id = auth.uid()
$$;

-- Le propriétaire s'en va (il quitte la ligue ou Miss Pronos) : la main passe au premier modo (admin), sinon au plus ancien membre.
-- Plus personne : la ligue disparaît.
create or replace function mf_private.league_succession() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nxt uuid;
begin
  if old.role <> 'owner' or not exists (select 1 from public.mf_leagues where id = old.league_id) then return null; end if;
  select user_id into nxt from public.mf_league_members
   where league_id = old.league_id order by (role = 'admin') desc, joined_at limit 1;
  if nxt is null then delete from public.mf_leagues where id = old.league_id;
  else update public.mf_league_members set role = 'owner' where league_id = old.league_id and user_id = nxt; end if;
  return null;
end $$;
create trigger mf_league_succession after delete on public.mf_league_members
  for each row execute function mf_private.league_succession();

-- ---------- Ce que voit l'app ----------
-- Mes ligues, avec leurs membres (identifiants et rôles ; les noms viennent de mf_board()).
create or replace function public.mf_my_leagues() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id, 'name', l.name, 'code', l.code, 'role', m.role, 'createdAt', l.created_at, 'joinedAt', m.joined_at,
    'members', (select jsonb_agg(jsonb_build_object('id', x.user_id, 'role', x.role, 'joinedAt', x.joined_at) order by x.joined_at)
                  from public.mf_league_members x where x.league_id = l.id)
  ) order by m.joined_at), '[]'::jsonb)
  from public.mf_league_members m
  join public.mf_leagues l on l.id = m.league_id
  where m.user_id = auth.uid()
$$;

-- Avant de rejoindre : le nom de la ligue, qui l'a créée, combien de membres.
create or replace function public.mf_league_preview(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  l public.mf_leagues%rowtype;
begin
  if me is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into l from public.mf_leagues where code = c;
  if not found then raise exception 'INVALID_CODE'; end if;
  return jsonb_build_object(
    'id', l.id, 'name', l.name, 'code', l.code,
    'members', (select count(*) from public.mf_league_members where league_id = l.id),
    'owner', (select coalesce(pr.pseudo, pl.pseudo, 'Joueur') from public.mf_league_members m
                join public.mf_players pl on pl.user_id = m.user_id
                left join public.profiles pr on pr.id = m.user_id
               where m.league_id = l.id and m.role = 'owner'),
    'member', exists (select 1 from public.mf_league_members where league_id = l.id and user_id = me));
end $$;

-- ---------- Ce que font les joueurs ----------
create or replace function public.mf_create_league(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  l public.mf_leagues%rowtype;
begin
  if me is null then raise exception 'AUTH_REQUIRED'; end if;
  if not exists (select 1 from public.mf_players where user_id = me) then raise exception 'NOT_PLAYER'; end if;
  if char_length(n) not between 2 and 40 then raise exception 'LEAGUE_NAME'; end if;
  if (select count(*) from public.mf_league_members where user_id = me and role = 'owner') >= 10 then raise exception 'LEAGUE_LIMIT'; end if;
  if (select count(*) from public.mf_league_members where user_id = me) >= 30 then raise exception 'LEAGUES_MAX'; end if;
  insert into public.mf_leagues (name, code, created_by) values (n, mf_private.new_league_code(), me) returning * into l;
  insert into public.mf_league_members (league_id, user_id, role) values (l.id, me, 'owner');
  return jsonb_build_object('id', l.id, 'name', l.name, 'code', l.code);
end $$;

create or replace function public.mf_join_league(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  l public.mf_leagues%rowtype;
begin
  if me is null then raise exception 'AUTH_REQUIRED'; end if;
  if not exists (select 1 from public.mf_players where user_id = me) then raise exception 'NOT_PLAYER'; end if;
  select * into l from public.mf_leagues where code = c;
  if not found then raise exception 'INVALID_CODE'; end if;
  if exists (select 1 from public.mf_league_members where league_id = l.id and user_id = me) then
    return jsonb_build_object('id', l.id, 'name', l.name, 'already', true);
  end if;
  if (select count(*) from public.mf_league_members where user_id = me) >= 30 then raise exception 'LEAGUES_MAX'; end if;
  if (select count(*) from public.mf_league_members where league_id = l.id) >= 100 then raise exception 'LEAGUE_FULL'; end if;
  insert into public.mf_league_members (league_id, user_id) values (l.id, me);
  return jsonb_build_object('id', l.id, 'name', l.name, 'already', false);
end $$;

create or replace function public.mf_leave_league(p_league uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  delete from public.mf_league_members where league_id = p_league and user_id = auth.uid();
  if not found then raise exception 'NOT_MEMBER'; end if;
end $$;

create or replace function public.mf_rename_league(p_league uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if coalesce(mf_private.league_role(p_league), '') not in ('owner', 'admin') then raise exception 'FORBIDDEN'; end if;
  if char_length(n) not between 2 and 40 then raise exception 'LEAGUE_NAME'; end if;
  update public.mf_leagues set name = n where id = p_league;
end $$;

-- Nouveau code : l'ancien code et l'ancien lien ne marchent plus. Les membres restent.
create or replace function public.mf_new_league_code(p_league uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := mf_private.new_league_code();
begin
  if coalesce(mf_private.league_role(p_league), '') not in ('owner', 'admin') then raise exception 'FORBIDDEN'; end if;
  update public.mf_leagues set code = c where id = p_league;
  return c;
end $$;

-- Rôles (propriétaire seulement) : modo (admin), simple membre, ou passer la main (il devient modo).
create or replace function public.mf_set_league_role(p_league uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if mf_private.league_role(p_league) is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  if p_user = me or p_role not in ('owner', 'admin', 'member') then raise exception 'FORBIDDEN'; end if;
  if not exists (select 1 from public.mf_league_members where league_id = p_league and user_id = p_user) then raise exception 'NOT_MEMBER'; end if;
  if p_role = 'owner' then
    update public.mf_league_members set role = 'admin' where league_id = p_league and user_id = me;
  end if;
  update public.mf_league_members set role = p_role where league_id = p_league and user_id = p_user;
end $$;

-- Retirer quelqu'un : le propriétaire retire qui il veut, un modo seulement les membres simples.
create or replace function public.mf_remove_league_member(p_league uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine text := mf_private.league_role(p_league);
  theirs text;
begin
  select role into theirs from public.mf_league_members where league_id = p_league and user_id = p_user;
  if theirs is null then raise exception 'NOT_MEMBER'; end if;
  if p_user = auth.uid() or not (mine = 'owner' or (mine = 'admin' and theirs = 'member')) then raise exception 'FORBIDDEN'; end if;
  delete from public.mf_league_members where league_id = p_league and user_id = p_user;
end $$;

create or replace function public.mf_delete_league(p_league uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if mf_private.league_role(p_league) is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  delete from public.mf_leagues where id = p_league;
end $$;

-- ---------- RLS et droits ----------
alter table public.mf_leagues        enable row level security;
alter table public.mf_league_members enable row level security;
create policy mf_leagues_members_read on public.mf_leagues for select to authenticated
  using (id in (select mf_private.my_leagues()));
create policy mf_league_members_read on public.mf_league_members for select to authenticated
  using (league_id in (select mf_private.my_leagues()));

revoke all on public.mf_leagues, public.mf_league_members from anon, authenticated;
grant select on public.mf_leagues, public.mf_league_members to authenticated;

revoke all on function mf_private.new_league_code(), mf_private.my_leagues(), mf_private.league_role(uuid), mf_private.league_succession() from public, anon;
grant execute on function mf_private.new_league_code(), mf_private.my_leagues(), mf_private.league_role(uuid), mf_private.league_succession() to authenticated, service_role;

revoke all on function public.mf_my_leagues(), public.mf_league_preview(text), public.mf_create_league(text), public.mf_join_league(text),
  public.mf_leave_league(uuid), public.mf_rename_league(uuid, text), public.mf_new_league_code(uuid),
  public.mf_set_league_role(uuid, uuid, text), public.mf_remove_league_member(uuid, uuid), public.mf_delete_league(uuid) from public, anon;
grant execute on function public.mf_my_leagues(), public.mf_league_preview(text), public.mf_create_league(text), public.mf_join_league(text),
  public.mf_leave_league(uuid), public.mf_rename_league(uuid, text), public.mf_new_league_code(uuid),
  public.mf_set_league_role(uuid, uuid, text), public.mf_remove_league_member(uuid, uuid), public.mf_delete_league(uuid) to authenticated;
