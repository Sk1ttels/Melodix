-- Крок 3: права власника сайту (корона, захищений нік, приховування порушників, статистика).
-- Виконати у Supabase → SQL Editor після supabase-2.sql (повторний запуск безпечний).

-- Хто власник. Список бачать усі (для корони), змінити його можна лише тут, у SQL Editor.
create table if not exists public.owners (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.owners enable row level security;
revoke all on public.owners from public, anon, authenticated;
grant select on public.owners to anon, authenticated;
drop policy if exists "read owners" on public.owners;
create policy "read owners" on public.owners for select using (true);

-- Права прив'язані до акаунта, а не до ніка
insert into public.owners (user_id) values ('75b8cbc3-4cef-4576-9043-e87a0f845657') on conflict do nothing;

create or replace function public.is_owner() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.owners o where o.user_id = auth.uid()) $$;
revoke execute on function public.is_owner() from public;
grant execute on function public.is_owner() to anon, authenticated;

-- ===== Нік власника не може взяти ніхто інший =====
create or replace function public.protect_owner_name() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
begin
  if auth.uid() is null or public.is_owner() then return new; end if;
  if exists (
    select 1 from public.owners o join public.scores s on s.user_id = o.user_id
    where lower(regexp_replace(s.name, '[^[:alnum:]]', '', 'g')) = lower(regexp_replace(new.name, '[^[:alnum:]]', '', 'g'))
  ) then
    new.name := 'Гравець';
  end if;
  return new;
end $$;
revoke execute on function public.protect_owner_name() from public, anon, authenticated;
drop trigger if exists protect_owner_name on public.scores;
create trigger protect_owner_name before insert or update on public.scores
  for each row execute function public.protect_owner_name();

-- ===== Приховування гравців із таблиці лідерів =====
create table if not exists public.hidden_players (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.hidden_players enable row level security;
revoke all on public.hidden_players from public, anon, authenticated;

create or replace function public.is_hidden(target uuid) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.hidden_players h where h.user_id = target) $$;
revoke execute on function public.is_hidden(uuid) from public;
grant execute on function public.is_hidden(uuid) to anon, authenticated;

drop policy if exists "read all" on public.scores;
drop policy if exists "read visible" on public.scores;
create policy "read visible" on public.scores for select
  using (auth.uid() = user_id or public.is_owner() or not public.is_hidden(user_id));

create or replace function public.owner_hide(target uuid, hide boolean) returns void
  language plpgsql security definer set search_path = ''
  as $$
begin
  if not public.is_owner() then raise exception 'owner only'; end if;
  if hide then
    insert into public.hidden_players (user_id) values (target) on conflict do nothing;
  else
    delete from public.hidden_players h where h.user_id = target;
  end if;
end $$;
revoke execute on function public.owner_hide(uuid, boolean) from public, anon;
grant execute on function public.owner_hide(uuid, boolean) to authenticated;

create or replace function public.owner_hidden() returns setof uuid
  language plpgsql stable security definer set search_path = ''
  as $$
begin
  if not public.is_owner() then raise exception 'owner only'; end if;
  return query select h.user_id from public.hidden_players h;
end $$;
revoke execute on function public.owner_hidden() from public, anon;
grant execute on function public.owner_hidden() to authenticated;

-- ===== Статистика для власника =====
create or replace function public.owner_stats() returns table (day date, event text, n int)
  language plpgsql stable security definer set search_path = ''
  as $$
begin
  if not public.is_owner() then raise exception 'owner only'; end if;
  return query select d.day, d.event, d.n from public.daily_stats d where d.day > current_date - 7 order by d.day desc, d.event;
end $$;
revoke execute on function public.owner_stats() from public, anon;
grant execute on function public.owner_stats() to authenticated;

-- Перевірка: має показати Skittles
select s.name, s.score from public.owners o join public.scores s on s.user_id = o.user_id;
