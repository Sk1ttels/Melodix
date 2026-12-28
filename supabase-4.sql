-- Крок 4: спільна таблиця рекордів «Арени».
-- Виконати один раз у Supabase → SQL Editor (повторний запуск безпечний).
-- Гравець має випадковий таємний номер зі свого браузера. Назовні видно лише нік, час, вбивства й складність.
create table if not exists public.arena_scores (
  player uuid primary key,
  name text not null check (char_length(name) between 2 and 20),
  seconds int not null check (seconds between 1 and 7200),
  kills int not null check (kills between 0 and 1000000),
  mode int not null check (mode between 0 and 4),
  updated_at timestamptz not null default now()
);
create index if not exists arena_scores_top on public.arena_scores (seconds desc, updated_at);
create table if not exists public.arena_runs (player uuid primary key, started_at timestamptz not null default now());
alter table public.arena_scores enable row level security;
alter table public.arena_runs enable row level security;
revoke all on public.arena_scores, public.arena_runs from public, anon, authenticated;

create or replace function public.arena_name(p_name text) returns text
  language sql immutable set search_path = ''
  as $$ select left(btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 20) $$;

-- початок забігу: час рахує сервер, тому рекорд не може бути довшим за справжню гру
create or replace function public.arena_begin(p_player uuid) returns void
  language sql security definer set search_path = ''
  as $$
  delete from public.arena_runs where started_at < now() - interval '1 day';
  insert into public.arena_runs (player) values (p_player) on conflict (player) do update set started_at = now();
$$;

create or replace function public.arena_submit(p_player uuid, p_name text, p_seconds int, p_kills int, p_mode int) returns boolean
  language plpgsql security definer set search_path = ''
  as $$
declare
  began timestamptz;
  nick text := public.arena_name(p_name);
  secs int;
begin
  if char_length(nick) < 2 or p_seconds < 1 or p_kills not between 0 and 1000000 or p_mode not between 0 and 4 then return false; end if;
  delete from public.arena_runs r where r.player = p_player returning r.started_at into began; -- один забіг, один запис
  if began is null then return false; end if;
  secs := least(p_seconds, 7200, ceil(extract(epoch from now() - began))::int + 2);
  insert into public.arena_scores as s (player, name, seconds, kills, mode) values (p_player, nick, secs, p_kills, p_mode)
  on conflict (player) do update set name = excluded.name, seconds = excluded.seconds, kills = excluded.kills, mode = excluded.mode, updated_at = now()
    where excluded.seconds > s.seconds;
  return true;
end $$;

create or replace function public.arena_rename(p_player uuid, p_name text) returns void
  language sql security definer set search_path = ''
  as $$ update public.arena_scores set name = public.arena_name(p_name) where player = p_player and char_length(public.arena_name(p_name)) >= 2 $$;

create or replace function public.arena_top(p_player uuid) returns table (place bigint, name text, seconds int, kills int, mode int, me boolean)
  language sql stable security definer set search_path = ''
  as $$
  with r as (select row_number() over (order by s.seconds desc, s.updated_at) as place, s.name, s.seconds, s.kills, s.mode, coalesce(s.player = p_player, false) as me from public.arena_scores s)
  select * from r where r.place <= 50 or r.me order by r.place
$$;

revoke execute on function public.arena_name(text), public.arena_begin(uuid), public.arena_submit(uuid, text, int, int, int), public.arena_rename(uuid, text), public.arena_top(uuid) from public, anon, authenticated;
grant execute on function public.arena_begin(uuid), public.arena_submit(uuid, text, int, int, int), public.arena_rename(uuid, text), public.arena_top(uuid) to anon, authenticated;

-- Прибрати гравця з поганим ніком:
-- delete from public.arena_scores where name = 'нік';
