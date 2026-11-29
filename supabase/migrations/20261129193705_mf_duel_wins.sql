-- Duels : on compte aussi les victoires de chaque Miss, pour expliquer son rang dans « Mon classement ».
-- Forme : { "<id>": { "w": victoires, "l": défaites } }, comptées à partir de cette migration.
alter table public.mf_duels add column wins jsonb not null default '{}' check (jsonb_typeof(wins) = 'object');
grant update (wins) on public.mf_duels to authenticated;
