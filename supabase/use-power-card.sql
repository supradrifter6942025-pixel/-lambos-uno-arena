create or replace function public.uno_use_power_card(p_item_id uuid)
returns table(card_color text, card_value text)
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  return query
  delete from public.uno_power_inventory
  where id = p_item_id and user_id = auth.uid()
  returning public.uno_power_inventory.card_color, public.uno_power_inventory.card_value;
  if not found then raise exception 'Power card not found in your bag'; end if;
end;
$$;
revoke all on function public.uno_use_power_card(uuid) from public;
grant execute on function public.uno_use_power_card(uuid) to authenticated;
