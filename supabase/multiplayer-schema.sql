-- Lambo's UNO Arena: multiplayer room/lobby schema
-- Run this entire file in Supabase SQL Editor. Enable Anonymous Sign-Ins first.

create table if not exists public.uno_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 18),
  rank text not null default 'Bronze',
  wins integer not null default 0 check (wins >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.uno_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) = 6),
  host_id uuid not null references auth.users(id) on delete cascade,
  max_players integer not null check (max_players between 2 and 6),
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  created_at timestamptz not null default now()
);
create table if not exists public.uno_room_players (
  room_id uuid not null references public.uno_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  rank text not null default 'Bronze',
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.uno_profiles enable row level security;
alter table public.uno_rooms enable row level security;
alter table public.uno_room_players enable row level security;

drop policy if exists "Authenticated users can read rooms" on public.uno_rooms;
create policy "Authenticated users can read rooms" on public.uno_rooms for select to authenticated using (true);
drop policy if exists "Authenticated users can read lobby players" on public.uno_room_players;
create policy "Authenticated users can read lobby players" on public.uno_room_players for select to authenticated using (true);
drop policy if exists "Players can leave their own room" on public.uno_room_players;
create policy "Players can leave their own room" on public.uno_room_players for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "Players can read their own profile" on public.uno_profiles;
create policy "Players can read their own profile" on public.uno_profiles for select to authenticated using (auth.uid() = id);

create or replace function public.create_uno_room(p_username text, p_rank text, p_max_players integer)
returns table(room_id uuid, room_code text)
language plpgsql security definer set search_path = public
as $$
declare v_code text; v_room_id uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if p_max_players < 2 or p_max_players > 6 then raise exception 'Room size must be 2 to 6'; end if;
  if char_length(trim(p_username)) < 2 or char_length(trim(p_username)) > 18 then raise exception 'Username must be 2 to 18 characters'; end if;
  insert into public.uno_profiles(id, username, rank) values(auth.uid(), trim(p_username), coalesce(p_rank,'Bronze'))
  on conflict(id) do update set username=excluded.username, rank=excluded.rank, updated_at=now();
  loop
    v_code := upper(substr(encode(gen_random_bytes(6),'hex'),1,6));
    exit when not exists(select 1 from public.uno_rooms r where r.code=v_code);
  end loop;
  insert into public.uno_rooms(code,host_id,max_players) values(v_code,auth.uid(),p_max_players) returning id into v_room_id;
  insert into public.uno_room_players(room_id,user_id,username,rank) values(v_room_id,auth.uid(),trim(p_username),coalesce(p_rank,'Bronze'));
  return query select v_room_id,v_code;
end;
$$;

create or replace function public.join_uno_room(p_code text, p_username text, p_rank text)
returns table(room_id uuid, room_code text, max_players integer)
language plpgsql security definer set search_path = public
as $$
declare v_room public.uno_rooms%rowtype; v_count integer;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if char_length(trim(p_username)) < 2 or char_length(trim(p_username)) > 18 then raise exception 'Username must be 2 to 18 characters'; end if;
  select * into v_room from public.uno_rooms r where r.code=upper(trim(p_code)) and r.status='waiting' for update;
  if not found then raise exception 'Room not found or the match has already started'; end if;
  select count(*) into v_count from public.uno_room_players p where p.room_id=v_room.id;
  if v_count >= v_room.max_players then raise exception 'This room is full'; end if;
  insert into public.uno_profiles(id,username,rank) values(auth.uid(),trim(p_username),coalesce(p_rank,'Bronze'))
  on conflict(id) do update set username=excluded.username,rank=excluded.rank,updated_at=now();
  insert into public.uno_room_players(room_id,user_id,username,rank) values(v_room.id,auth.uid(),trim(p_username),coalesce(p_rank,'Bronze'))
  on conflict(room_id,user_id) do update set username=excluded.username,rank=excluded.rank;
  return query select v_room.id,v_room.code,v_room.max_players;
end;
$$;
revoke all on function public.create_uno_room(text,text,integer) from public;
revoke all on function public.join_uno_room(text,text,text) from public;
grant execute on function public.create_uno_room(text,text,integer) to authenticated;
grant execute on function public.join_uno_room(text,text,text) to authenticated;
grant select on public.uno_rooms to authenticated;
grant select,delete on public.uno_room_players to authenticated;
grant select on public.uno_profiles to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.uno_room_players;
exception when duplicate_object then null;
end $$;
