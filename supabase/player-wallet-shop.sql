-- Per-player UNO Arena wallet and shop. Run once in Supabase SQL Editor.
create table if not exists public.uno_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.uno_power_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  card_color text not null check (card_color in ('red','blue','green','yellow','wild')),
  card_value text not null check (card_value in ('+2','+4')),
  purchase_price integer not null check (purchase_price in (50,100,150)),
  purchased_at timestamptz not null default now()
);
alter table public.uno_wallets enable row level security;
alter table public.uno_power_inventory enable row level security;
revoke all on public.uno_wallets from anon, authenticated;
revoke all on public.uno_power_inventory from anon, authenticated;

create or replace function public.uno_get_wallet()
returns table(coins integer, inventory jsonb)
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  insert into public.uno_wallets(user_id) values(auth.uid()) on conflict(user_id) do nothing;
  return query
  select w.coins, coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', i.id, 'color', i.card_color, 'value', i.card_value,
      'purchasePrice', i.purchase_price,
      'purchasedAt', (extract(epoch from i.purchased_at) * 1000)::bigint
    ) order by i.purchased_at)
    from public.uno_power_inventory i where i.user_id = auth.uid()
  ), '[]'::jsonb)
  from public.uno_wallets w where w.user_id = auth.uid();
end;
$$;

create or replace function public.uno_buy_power_card(p_color text, p_value text)
returns integer language plpgsql security definer set search_path = public
as $$
declare v_price integer;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if p_value = '+2' and p_color in ('red','blue','green','yellow') then v_price := 50;
  elsif p_value = '+2' and p_color = 'wild' then v_price := 100;
  elsif p_value = '+4' and p_color = 'wild' then v_price := 150;
  else raise exception 'That card is not available in the shop'; end if;
  insert into public.uno_wallets(user_id) values(auth.uid()) on conflict(user_id) do nothing;
  update public.uno_wallets set coins = coins - v_price, updated_at = now()
    where user_id = auth.uid() and coins >= v_price;
  if not found then raise exception 'Not enough coins'; end if;
  insert into public.uno_power_inventory(user_id,card_color,card_value,purchase_price)
    values(auth.uid(),p_color,p_value,v_price);
  return v_price;
end;
$$;

create or replace function public.uno_sell_power_card(p_item_id uuid)
returns integer language plpgsql security definer set search_path = public
as $$
declare v_item public.uno_power_inventory%rowtype; v_payout integer;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  select * into v_item from public.uno_power_inventory
    where id = p_item_id and user_id = auth.uid() for update;
  if not found then raise exception 'Power card not found in your inventory'; end if;
  if now() >= v_item.purchased_at + interval '1 minute' then v_payout := v_item.purchase_price;
  else v_payout := round(v_item.purchase_price * 0.70); end if;
  delete from public.uno_power_inventory where id = v_item.id;
  insert into public.uno_wallets(user_id) values(auth.uid()) on conflict(user_id) do nothing;
  update public.uno_wallets set coins = coins + v_payout, updated_at = now()
    where user_id = auth.uid();
  return v_payout;
end;
$$;

create or replace function public.uno_award_win_coins()
returns integer language plpgsql security definer set search_path = public
as $$
declare v_coins integer;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  insert into public.uno_wallets(user_id,coins) values(auth.uid(),10)
  on conflict(user_id) do update
    set coins = public.uno_wallets.coins + 10, updated_at = now()
  returning coins into v_coins;
  return v_coins;
end;
$$;

revoke all on function public.uno_get_wallet() from public;
revoke all on function public.uno_buy_power_card(text,text) from public;
revoke all on function public.uno_sell_power_card(uuid) from public;
revoke all on function public.uno_award_win_coins() from public;
grant execute on function public.uno_get_wallet() to authenticated;
grant execute on function public.uno_buy_power_card(text,text) to authenticated;
grant execute on function public.uno_sell_power_card(uuid) to authenticated;
grant execute on function public.uno_award_win_coins() to authenticated;
