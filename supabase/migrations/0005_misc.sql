-- CENNA SHOP — public stock helpers.
-- Product units hold credentials, so the browser must never query them directly.

create or replace function public.product_stock(p_product_id uuid)
returns integer
language sql stable security definer set search_path = public as $$
  select case
    when p.stock_mode = 'unit' then (
      select count(*)::int from public.product_units u
      where u.product_id = p.id and u.status = 'available'
    )
    else p.stock_quantity
  end
  from public.products p
  where p.id = p_product_id;
$$;

create or replace function public.product_stock_map()
returns table (product_id uuid, stock integer)
language sql stable security definer set search_path = public as $$
  select p.id,
         case
           when p.stock_mode = 'unit' then (
             select count(*)::int from public.product_units u
             where u.product_id = p.id and u.status = 'available'
           )
           else p.stock_quantity
         end as stock
  from public.products p
  where p.is_active;
$$;

grant execute on function public.product_stock(uuid) to anon, authenticated, service_role;
grant execute on function public.product_stock_map() to anon, authenticated, service_role;
