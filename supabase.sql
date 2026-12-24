create table public.scores (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 2 and 20),
  score int not null default 0 check (score >= 0),
  streak int not null default 0 check (streak >= 0)
);
alter table public.scores enable row level security;
create policy "read all" on public.scores for select using (true);
create policy "insert own" on public.scores for insert with check (auth.uid() = user_id);
create policy "update own" on public.scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select on public.scores to anon, authenticated;
grant insert, update on public.scores to authenticated;

-- самостійне видалення акаунта (рядок у scores видаляється разом із ним)
create or replace function public.delete_me() returns void
  language sql security definer set search_path = ''
  as $$ delete from auth.users where id = auth.uid() $$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
