-- CENNA SHOP — server-side business logic.
-- Every balance change and every order happens inside these SECURITY DEFINER functions.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_username text;
begin
  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(coalesce(new.email, 'user'), '@', 1)
  );

  if exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := v_username || '_' || substr(new.id::text, 1, 4);
  end if;

  insert into public.profiles (id, email, username)
  values (new.id, coalesce(new.email, ''), v_username)
  on conflict (id) do nothing;

  insert into public.wallets (user_id) values (new.id)
  on conflict (user_id) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.validate_voucher(p_code text, p_subtotal bigint)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v public.vouchers%rowtype;
  v_discount bigint;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('valid', false, 'message', 'Vui lòng nhập mã giảm giá.');
  end if;

  select * into v from public.vouchers
  where upper(code) = upper(trim(p_code)) and is_active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
    and (max_uses is null or used_count < max_uses);

  if not found then
    return jsonb_build_object('valid', false, 'message', 'Mã không hợp lệ hoặc đã hết lượt sử dụng.');
  end if;

  if p_subtotal < coalesce(v.min_order, 0) then
    return jsonb_build_object('valid', false, 'message', 'Đơn hàng chưa đạt giá trị tối thiểu của mã.');
  end if;

  v_discount := case
    when v.discount_type = 'percent' then floor(p_subtotal * v.value / 100.0)::bigint
    else v.value
  end;
  v_discount := least(v_discount, p_subtotal);

  return jsonb_build_object('valid', true, 'code', v.code, 'discount', v_discount);
end $$;

create or replace function public.place_order(
  p_items jsonb,
  p_voucher_code text default null,
  p_note text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_total bigint;
  v_line record;
  v_product public.products%rowtype;
  v_price bigint;
  v_avail bigint;
  v_voucher public.vouchers%rowtype;
  v_wallet public.wallets%rowtype;
  v_order_id uuid;
  v_code text;
  v_unit record;
  v_creds jsonb;
  v_pending integer := 0;
  v_item record;
  v_clean_code text;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  create temp table if not exists _order_lines (
    product_id uuid,
    quantity integer,
    unit_price bigint,
    product_name text,
    product_type public.product_type,
    game public.game_key,
    stock_mode public.stock_mode
  ) on commit drop;
  delete from _order_lines;

  for v_line in
    select (x->>'product_id')::uuid as product_id,
           sum(greatest(coalesce((x->>'quantity')::int, 0), 0))::int as quantity
    from jsonb_array_elements(p_items) x
    group by 1
  loop
    if v_line.quantity < 1 or v_line.quantity > 20 then
      raise exception 'INVALID_QUANTITY';
    end if;

    select * into v_product from public.products where id = v_line.product_id for update;
    if not found or not v_product.is_active then
      raise exception 'PRODUCT_UNAVAILABLE';
    end if;

    v_price := v_product.price;
    if v_product.sale_price is not null
       and (v_product.sale_ends_at is null or v_product.sale_ends_at > now()) then
      v_price := v_product.sale_price;
    end if;

    if v_product.stock_mode = 'unit' then
      select count(*) into v_avail
      from public.product_units
      where product_id = v_product.id and status = 'available';
    else
      v_avail := v_product.stock_quantity;
    end if;

    if v_avail < v_line.quantity then
      raise exception 'OUT_OF_STOCK:%', v_product.name;
    end if;

    v_subtotal := v_subtotal + v_price * v_line.quantity;

    insert into _order_lines values (
      v_product.id, v_line.quantity, v_price, v_product.name,
      v_product.type, v_product.game, v_product.stock_mode
    );
  end loop;

  if v_subtotal <= 0 then
    raise exception 'EMPTY_CART';
  end if;

  v_clean_code := nullif(upper(trim(coalesce(p_voucher_code, ''))), '');

  if v_clean_code is not null then
    select * into v_voucher from public.vouchers
    where upper(code) = v_clean_code and is_active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now())
      and (max_uses is null or used_count < max_uses)
    for update;

    if not found then raise exception 'INVALID_VOUCHER'; end if;
    if v_subtotal < coalesce(v_voucher.min_order, 0) then raise exception 'VOUCHER_MIN_ORDER'; end if;

    v_discount := case
      when v_voucher.discount_type = 'percent' then floor(v_subtotal * v_voucher.value / 100.0)::bigint
      else v_voucher.value
    end;
    v_discount := least(v_discount, v_subtotal);

    update public.vouchers set used_count = used_count + 1 where id = v_voucher.id;
  end if;

  v_total := v_subtotal - v_discount;

  select * into v_wallet from public.wallets where user_id = v_uid for update;
  if not found then
    insert into public.wallets (user_id) values (v_uid) returning * into v_wallet;
  end if;
  if v_wallet.available < v_total then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;

  update public.wallets
  set available = available - v_total, updated_at = now()
  where user_id = v_uid;

  v_code := 'CS' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD')
            || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (code, user_id, subtotal, discount, total, voucher_code, status, note, paid_at)
  values (v_code, v_uid, v_subtotal, v_discount, v_total, v_clean_code, 'paid', nullif(trim(coalesce(p_note, '')), ''), now())
  returning id into v_order_id;

  for v_item in select * from _order_lines loop
    v_creds := null;

    if v_item.stock_mode = 'unit' then
      for v_unit in
        select * from public.product_units
        where product_id = v_item.product_id and status = 'available'
        order by created_at
        limit v_item.quantity
        for update
      loop
        update public.product_units
        set status = 'sold', sold_at = now(), order_id = v_order_id
        where id = v_unit.id;

        v_creds := coalesce(v_creds, '[]'::jsonb)
          || jsonb_build_array(jsonb_build_object(
               'username', v_unit.username,
               'password', v_unit.password,
               'note', v_unit.note
             ));
      end loop;
    else
      update public.products
      set stock_quantity = stock_quantity - v_item.quantity
      where id = v_item.product_id;
    end if;

    insert into public.order_items (
      order_id, product_id, product_name, product_type, game, unit_price, quantity, credentials, status
    ) values (
      v_order_id, v_item.product_id, v_item.product_name, v_item.product_type, v_item.game,
      v_item.unit_price, v_item.quantity, v_creds,
      case when v_item.stock_mode = 'unit'
           then 'delivered'::public.item_status
           else 'pending'::public.item_status end
    );

    if v_item.stock_mode <> 'unit' then
      v_pending := v_pending + 1;
    end if;
  end loop;

  if v_pending = 0 then
    update public.orders set status = 'delivered', delivered_at = now() where id = v_order_id;
  end if;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, reference, note)
  values (v_uid, 'purchase', -v_total, v_wallet.available - v_total, v_code, 'Thanh toán đơn hàng ' || v_code);

  insert into public.activity_logs (actor_id, action, entity, entity_id, meta)
  values (v_uid, 'order.created', 'orders', v_order_id::text,
          jsonb_build_object('code', v_code, 'total', v_total));

  return v_order_id;
end $$;

create or replace function public.request_deposit(
  p_amount bigint,
  p_method text,
  p_reference text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_amount is null or p_amount < 10000 or p_amount > 50000000 then
    raise exception 'INVALID_AMOUNT';
  end if;
  if p_method not in ('vietqr', 'momo', 'zalopay', 'bank') then
    raise exception 'INVALID_METHOD';
  end if;

  insert into public.deposit_requests (user_id, amount, method, reference)
  values (auth.uid(), p_amount, p_method, nullif(trim(coalesce(p_reference, '')), ''))
  returning id into v_id;

  insert into public.activity_logs (actor_id, action, entity, entity_id, meta)
  values (auth.uid(), 'deposit.requested', 'deposit_requests', v_id::text,
          jsonb_build_object('amount', p_amount, 'method', p_method));

  return v_id;
end $$;

create or replace function public.admin_review_deposit(
  p_id uuid,
  p_approve boolean,
  p_note text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_req public.deposit_requests%rowtype;
  v_wallet public.wallets%rowtype;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;

  select * into v_req from public.deposit_requests where id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_req.status <> 'pending' then raise exception 'ALREADY_REVIEWED'; end if;

  if p_approve then
    select * into v_wallet from public.wallets where user_id = v_req.user_id for update;
    if not found then
      insert into public.wallets (user_id) values (v_req.user_id) returning * into v_wallet;
    end if;

    update public.wallets
    set available = available + v_req.amount, updated_at = now()
    where user_id = v_req.user_id;

    insert into public.wallet_transactions (user_id, type, amount, balance_after, reference, note)
    values (v_req.user_id, 'deposit', v_req.amount, v_wallet.available + v_req.amount,
            v_req.id::text, 'Nạp tiền qua ' || v_req.method);
  end if;

  update public.deposit_requests
  set status = case when p_approve then 'approved'::public.deposit_status else 'rejected'::public.deposit_status end,
      admin_note = nullif(trim(coalesce(p_note, '')), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_id;

  insert into public.activity_logs (actor_id, action, entity, entity_id, meta)
  values (auth.uid(), case when p_approve then 'deposit.approved' else 'deposit.rejected' end,
          'deposit_requests', p_id::text,
          jsonb_build_object('amount', v_req.amount, 'user', v_req.user_id));
end $$;

create or replace function public.admin_adjust_wallet(
  p_user uuid,
  p_amount bigint,
  p_note text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_wallet public.wallets%rowtype;
  v_new bigint;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_amount is null or p_amount = 0 or abs(p_amount) > 100000000 then
    raise exception 'INVALID_AMOUNT';
  end if;

  select * into v_wallet from public.wallets where user_id = p_user for update;
  if not found then raise exception 'NOT_FOUND'; end if;

  v_new := v_wallet.available + p_amount;
  if v_new < 0 then raise exception 'INSUFFICIENT_BALANCE'; end if;

  update public.wallets set available = v_new, updated_at = now() where user_id = p_user;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, reference, note)
  values (p_user, 'adjustment', p_amount, v_new, null, nullif(trim(coalesce(p_note, '')), ''));

  insert into public.activity_logs (actor_id, action, entity, entity_id, meta)
  values (auth.uid(), 'wallet.adjusted', 'wallets', p_user::text,
          jsonb_build_object('amount', p_amount, 'note', p_note));
end $$;

create or replace function public.admin_set_role(
  p_user uuid,
  p_role public.user_role
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'CANNOT_DEMOTE_SELF'; end if;

  update public.profiles set role = p_role where id = p_user;

  insert into public.activity_logs (actor_id, action, entity, entity_id, meta)
  values (auth.uid(), 'user.role_changed', 'profiles', p_user::text, jsonb_build_object('role', p_role));
end $$;

create or replace function public.admin_mark_item_delivered(p_item_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_item public.order_items%rowtype;
  v_left integer;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;

  update public.order_items set status = 'delivered' where id = p_item_id
  returning * into v_item;
  if not found then raise exception 'NOT_FOUND'; end if;

  select count(*) into v_left from public.order_items
  where order_id = v_item.order_id and status = 'pending';

  if v_left = 0 then
    update public.orders set status = 'delivered', delivered_at = now()
    where id = v_item.order_id and status <> 'delivered';
  end if;

  insert into public.activity_logs (actor_id, action, entity, entity_id, meta)
  values (auth.uid(), 'order.item_delivered', 'order_items', p_item_id::text,
          jsonb_build_object('order', v_item.order_id));
end $$;
