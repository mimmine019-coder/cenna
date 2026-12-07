-- CENNA SHOP — schema
-- Money is stored as bigint VND (no decimals).

create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_type as enum ('account', 'currency', 'combo');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.game_key as enum ('freefire', 'roblox', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.stock_mode as enum ('unit', 'quantity');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum ('pending', 'paid', 'delivered', 'cancelled', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.item_status as enum ('pending', 'delivered');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.tx_type as enum ('deposit', 'purchase', 'refund', 'adjustment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.deposit_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.discount_type as enum ('percent', 'fixed');
exception when duplicate_object then null; end $$;

-- auth.uid()/auth.role() are normally provided by Supabase's initial schema;
-- create them when running against a plain Postgres + GoTrue stack.
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(coalesce(
    (current_setting('request.jwt.claims', true)::jsonb ->> 'sub'),
    nullif(current_setting('request.jwt.claim.sub', true), '')
  ), '')::uuid;
$$;

create or replace function auth.role() returns text
language sql stable as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb ->> 'role'),
    nullif(current_setting('request.jwt.claim.role', true), '')
  );
$$;

create or replace function auth.email() returns text
language sql stable as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb ->> 'email'),
    nullif(current_setting('request.jwt.claim.email', true), '')
  );
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  username text not null,
  role public.user_role not null default 'user',
  avatar_url text,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_key on public.profiles (lower(username));

create table if not exists public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  available bigint not null default 0 check (available >= 0),
  pending bigint not null default 0 check (pending >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  type public.product_type not null,
  game public.game_key not null default 'other',
  price bigint not null check (price >= 0),
  sale_price bigint check (sale_price is null or sale_price >= 0),
  sale_ends_at timestamptz,
  image_url text,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  stock_mode public.stock_mode not null default 'quantity',
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_type_idx on public.products (type, is_active);
create index if not exists products_game_idx on public.products (game);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  subtotal bigint not null,
  discount bigint not null default 0,
  total bigint not null,
  voucher_code text,
  status public.order_status not null default 'paid',
  note text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  delivered_at timestamptz
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

create table if not exists public.product_units (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  username text not null,
  password text not null,
  note text,
  status text not null default 'available' check (status in ('available', 'sold')),
  order_id uuid references public.orders(id) on delete set null,
  sold_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists product_units_stock_idx on public.product_units (product_id, status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_type public.product_type not null,
  game public.game_key not null default 'other',
  unit_price bigint not null,
  quantity integer not null check (quantity > 0),
  credentials jsonb,
  status public.item_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists order_items_order_idx on public.order_items (order_id);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.tx_type not null,
  amount bigint not null,
  balance_after bigint not null,
  reference text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists wallet_tx_user_idx on public.wallet_transactions (user_id, created_at desc);

create table if not exists public.deposit_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null check (amount > 0),
  method text not null check (method in ('vietqr', 'momo', 'zalopay', 'bank')),
  reference text,
  status public.deposit_status not null default 'pending',
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists deposits_user_idx on public.deposit_requests (user_id, created_at desc);
create index if not exists deposits_status_idx on public.deposit_requests (status);

create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type public.discount_type not null,
  value bigint not null check (value > 0),
  min_order bigint not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  link_url text,
  sort integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_idx on public.activity_logs (created_at desc);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
for each row execute function public.touch_updated_at();

drop trigger if exists wallets_touch on public.wallets;
create trigger wallets_touch before update on public.wallets
for each row execute function public.touch_updated_at();
