-- Крок 2: захист таблиці лідерів і проста статистика відвідувань.
-- Виконати один раз у Supabase → SQL Editor (повторний запуск безпечний).

-- ===== 1. Захист очок =====
-- Гра рахує очки в браузері, тому повністю виключити обман не можна.
-- Але тепер очки не можуть зрости швидше, ніж реально зіграти: зайве обрізається, а не викликає помилку.
create table if not exists public.score_limits (
  user_id uuid primary key references auth.users on delete cascade,
  saved_at timestamptz not null default now(),
  day date not null default current_date,
  gained int not null default 0
);
alter table public.score_limits enable row level security;
revoke all on public.score_limits from public, anon, authenticated;

create or replace function public.limit_score() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
declare
  lim public.score_limits;
  secs int;
  room int;
begin
  -- правки власника з панелі Supabase не обмежуємо
  if auth.uid() is null then return new; end if;

  if tg_op = 'INSERT' then
    -- upsert для наявного гравця: рішення ухвалить гілка UPDATE
    if exists (select 1 from public.scores s where s.user_id = new.user_id) then return new; end if;
    -- новий акаунт може принести прогрес, зароблений до реєстрації
    new.score := least(new.score, 20000);
    new.streak := least(new.streak, 100);
    insert into public.score_limits (user_id) values (new.user_id) on conflict do nothing;
    return new;
  end if;

  insert into public.score_limits (user_id) values (new.user_id) on conflict do nothing;
  select * into lim from public.score_limits l where l.user_id = new.user_id for update;
  secs := least(extract(epoch from now() - lim.saved_at), 86400)::int;
  if lim.day <> current_date then lim.gained := 0; end if;

  -- один раунд дає до 600 очок; далі до 60 за секунду і не більше 50 000 на день
  room := greatest(0, least(600 + 60 * secs, 50000 - lim.gained));
  if new.score > old.score then
    new.score := least(new.score::bigint, old.score::bigint + room)::int;
  end if;
  new.streak := least(new.streak::bigint, old.streak::bigint + 1 + secs / 3)::int;

  update public.score_limits l
    set saved_at = now(), day = current_date, gained = lim.gained + greatest(0, new.score - old.score)
    where l.user_id = new.user_id;
  return new;
end $$;
revoke execute on function public.limit_score() from public, anon, authenticated;

drop trigger if exists limit_score on public.scores;
create trigger limit_score before insert or update on public.scores
  for each row execute function public.limit_score();

-- ===== 2. Статистика =====
-- Лише лічильники за день: без IP, cookie та даних про конкретних людей.
create table if not exists public.daily_stats (
  day date not null default current_date,
  event text not null,
  n int not null default 0,
  primary key (day, event)
);
alter table public.daily_stats enable row level security;
revoke all on public.daily_stats from public, anon, authenticated;

create or replace function public.hit(events text[]) returns void
  language sql security definer set search_path = ''
  as $$
  insert into public.daily_stats as d (event, n)
  select distinct e, 1 from unnest(events) e
  where e in ('visit', 'new', 'phone', 'computer', 'play', 'round', 'daily', 'lite',
    'from_telegram', 'from_search', 'from_social', 'from_direct', 'from_other', 'in_telegram')
  order by e
  on conflict (day, event) do update set n = d.n + 1
$$;
revoke execute on function public.hit(text[]) from public;
grant execute on function public.hit(text[]) to anon, authenticated;

-- Подивитися статистику за 30 днів:
-- select day, jsonb_object_agg(event, n) from public.daily_stats where day > current_date - 30 group by day order by day desc;
-- Перевірити підозрілі рекорди:
-- select name, score, streak from public.scores order by score desc limit 20;
