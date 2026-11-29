-- Multiplayer live-game state. Run once in Supabase SQL Editor.
create table if not exists public.uno_game_state (
  room_id uuid primary key references public.uno_rooms(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.uno_game_state enable row level security;
drop policy if exists "Room members can read game state" on public.uno_game_state;
create policy "Room members can read game state" on public.uno_game_state
for select to authenticated using (
  exists (select 1 from public.uno_room_players p where p.room_id = uno_game_state.room_id and p.user_id = auth.uid())
);
drop policy if exists "Room host can create game state" on public.uno_game_state;
create policy "Room host can create game state" on public.uno_game_state
for insert to authenticated with check (
  exists (select 1 from public.uno_rooms r where r.id = uno_game_state.room_id and r.host_id = auth.uid())
);
drop policy if exists "Room members can update game state" on public.uno_game_state;
create policy "Room members can update game state" on public.uno_game_state
for update to authenticated using (
  exists (select 1 from public.uno_room_players p where p.room_id = uno_game_state.room_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from public.uno_room_players p where p.room_id = uno_game_state.room_id and p.user_id = auth.uid())
);
grant select, insert, update on public.uno_game_state to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.uno_game_state;
exception when duplicate_object then null;
end $$;
