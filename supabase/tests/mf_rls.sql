-- Scénarios RLS de Miss Pronos, à lancer tel quel (MCP execute_sql ou psql) : tout est annulé à la fin
-- (l'exception finale renvoie le rapport et défait la transaction). Remplacer les deux uuid par deux comptes existants,
-- le premier étant admin (profiles.role = 'admin').
do $$
declare
  val uuid := '00000000-0000-0000-0000-000000000001';   -- admin
  manon uuid := '00000000-0000-0000-0000-000000000002'; -- joueuse
  r text[] := '{}';
  n int; b jsonb; t text;
  res12 text[] := array['tahiti','normandie','guadeloupe','martinique','provence','alsace','reunion','corse','iledefrance','nouvellecaledonie','bretagne','guyane'];
begin
  perform set_config('request.jwt.claims', json_build_object('sub', manon, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.mf_players (pseudo) values (null);
  begin insert into public.mf_players (user_id) values (val); r := array_append(r, 'FAIL insert pour un autre'); exception when others then r := array_append(r, 'ok insert pour un autre refusé'); end;
  insert into public.mf_pronos (top12, top3) values (array['tahiti','corse','alsace'], array['tahiti',null,null]) on conflict (user_id) do update set top12 = excluded.top12, top3 = excluded.top3;
  begin update public.mf_pronos set top12 = array['tahiti','atlantis']; r := array_append(r, 'FAIL id inconnu'); exception when others then r := array_append(r, 'ok ' || sqlerrm); end;
  begin update public.mf_pronos set top3 = array['provence',null,null]; r := array_append(r, 'FAIL top3 hors top12'); exception when others then r := array_append(r, 'ok ' || sqlerrm); end;
  update public.mf_show set stage = 2; get diagnostics n = row_count; r := array_append(r, 'joueuse modifie la régie : ' || n || ' ligne (attendu 0)');
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', val, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.mf_players default values;
  insert into public.mf_pronos (top12, top3) values (res12, array['guadeloupe','tahiti','provence']);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', manon, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  b := public.mf_board();
  select string_agg((p->>'name') || ' prono=' || coalesce(p->'prono'->>'top3', 'masqué'), ' | ') into t from jsonb_array_elements(b->'players') p;
  r := array_append(r, 'avant le show : ' || t);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', val, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.mf_show set stage = 0;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', manon, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin update public.mf_pronos set top3 = array['corse',null,null]; r := array_append(r, 'FAIL prono après fermeture'); exception when others then r := array_append(r, 'ok ' || sqlerrm); end;
  begin insert into public.mf_live (top5) values (array['tahiti']); r := array_append(r, 'FAIL top5 aux défilés'); exception when others then r := array_append(r, 'ok ' || sqlerrm); end;
  execute 'reset role';
  raise exception E'RAPPORT\n%', array_to_string(r, E'\n');
end $$;
