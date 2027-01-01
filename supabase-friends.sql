-- SWEAT friends. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Shares only: first name, sessions and active minutes this week, streak, muscles trained, last workout name.
create table if not exists public.sweat_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  name text not null default '' check (length(name) <= 40),
  stats jsonb not null default '{}' check (length(stats::text) < 4000),
  updated_at timestamptz not null default now()
);
create table if not exists public.sweat_friends (
  from_id uuid not null references auth.users(id) on delete cascade,
  to_id uuid not null references auth.users(id) on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
alter table public.sweat_profiles enable row level security;
alter table public.sweat_friends enable row level security;

revoke all on public.sweat_profiles, public.sweat_friends from anon, authenticated;
grant select, insert, update, delete on public.sweat_profiles to authenticated;
grant select, delete on public.sweat_friends to authenticated;
grant update (accepted) on public.sweat_friends to authenticated;

drop policy if exists "own profile" on public.sweat_profiles;
create policy "own profile" on public.sweat_profiles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- accepted friends, plus whoever has sent you a request (so you can see who is asking)
drop policy if exists "friends can read" on public.sweat_profiles;
create policy "friends can read" on public.sweat_profiles for select to authenticated using (
  exists (select 1 from public.sweat_friends f
          where (f.from_id = auth.uid() and f.to_id = sweat_profiles.user_id and f.accepted)
             or (f.to_id = auth.uid() and f.from_id = sweat_profiles.user_id)));

drop policy if exists "see own links" on public.sweat_friends;
create policy "see own links" on public.sweat_friends for select to authenticated using (auth.uid() in (from_id, to_id));
drop policy if exists "accept requests" on public.sweat_friends;
create policy "accept requests" on public.sweat_friends for update to authenticated
  using (to_id = auth.uid()) with check (to_id = auth.uid());
drop policy if exists "remove links" on public.sweat_friends;
create policy "remove links" on public.sweat_friends for delete to authenticated using (auth.uid() in (from_id, to_id));

-- the only way to create a request: you need the other person's friend code
create or replace function public.sweat_add_friend(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from public.sweat_profiles where user_id = me) then return 'noprofile'; end if;
  select user_id into them from public.sweat_profiles where code = upper(trim(p_code));
  if them is null then return 'notfound'; end if;
  if them = me then return 'self'; end if;
  update public.sweat_friends set accepted = true where from_id = them and to_id = me;
  if found then return 'accepted'; end if;
  insert into public.sweat_friends (from_id, to_id) values (me, them) on conflict do nothing;
  return 'sent';
end $$;
revoke all on function public.sweat_add_friend(text) from public, anon;
grant execute on function public.sweat_add_friend(text) to authenticated;
