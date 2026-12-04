-- CENNA SHOP — row level security and grants.
-- The browser can only read what a policy allows; every write that moves money
-- goes through the SECURITY DEFINER functions in 0002.

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.products enable row level security;
alter table public.product_units enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.deposit_requests enable row level security;
alter table public.vouchers enable row level security;
alter table public.banners enable row level security;
alter table public.site_settings enable row level security;
alter table public.activity_logs enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- wallets (read-only for owners; writes only through functions)
drop policy if exists wallets_select on public.wallets;
create policy wallets_select on public.wallets
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists wallet_tx_select on public.wallet_transactions;
create policy wallet_tx_select on public.wallet_transactions
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

-- products
drop policy if exists products_select on public.products;
create policy products_select on public.products
for select to anon, authenticated
using (is_active or public.is_admin());

drop policy if exists products_admin_write on public.products;
create policy products_admin_write on public.products
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- product units (credentials — admin only)
drop policy if exists units_admin_all on public.product_units;
create policy units_admin_all on public.product_units
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- orders
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists orders_admin_update on public.orders;
create policy orders_admin_update on public.orders
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items
for select to authenticated
using (
  public.is_admin()
  or exists (select 1 from public.orders o where o.id = order_items.order_id and o.user_id = auth.uid())
);

drop policy if exists order_items_admin_update on public.order_items;
create policy order_items_admin_update on public.order_items
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- deposits
drop policy if exists deposits_select on public.deposit_requests;
create policy deposits_select on public.deposit_requests
for select to authenticated
using (user_id = auth.uid() or public.is_admin());

-- vouchers
drop policy if exists vouchers_select on public.vouchers;
create policy vouchers_select on public.vouchers
for select to authenticated
using (
  public.is_admin()
  or (is_active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now()))
);

drop policy if exists vouchers_admin_write on public.vouchers;
create policy vouchers_admin_write on public.vouchers
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- banners
drop policy if exists banners_select on public.banners;
create policy banners_select on public.banners
for select to anon, authenticated
using (is_active or public.is_admin());

drop policy if exists banners_admin_write on public.banners;
create policy banners_admin_write on public.banners
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- site settings: a few keys are public, everything else is admin
drop policy if exists settings_select on public.site_settings;
create policy settings_select on public.site_settings
for select to anon, authenticated
using (
  public.is_admin()
  or key in ('site_name', 'slogan', 'hotline', 'bank_info', 'momo_number', 'zalopay_number')
);

drop policy if exists settings_admin_write on public.site_settings;
create policy settings_admin_write on public.site_settings
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- activity logs
drop policy if exists logs_admin_select on public.activity_logs;
create policy logs_admin_select on public.activity_logs
for select to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------------
-- grants: table privileges are the outer door, RLS is the inner door.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- money tables: no direct writes from a user token, only functions
revoke insert, update, delete on public.wallets from authenticated;
revoke insert, update, delete on public.wallet_transactions from authenticated;
revoke insert, update, delete on public.deposit_requests from authenticated;
revoke insert, update, delete on public.orders from authenticated;
revoke insert, update, delete on public.order_items from authenticated;
revoke insert, update, delete on public.product_units from authenticated;
revoke insert, update, delete on public.activity_logs from authenticated;

-- admins still need to update orders/items from the dashboard
grant update on public.orders to authenticated;
grant update on public.order_items to authenticated;

-- profile: users may only change their display name and avatar
revoke update on public.profiles from authenticated;
grant update (username, avatar_url) on public.profiles to authenticated;

grant execute on all functions in schema public to anon, authenticated, service_role;
