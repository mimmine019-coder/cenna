-- CENNA SHOP — development seed (local stack only).
-- Contains demo credentials for local testing; do not run in production.

insert into public.site_settings (key, value) values
  ('site_name', '"CENNA SHOP"'),
  ('slogan', '"Uy tín – Giá tốt – ACC game & KC chất lượng."'),
  ('hotline', '"0900 000 000"'),
  ('bank_info', '"Vietcombank • 0123456789 • CENNA SHOP"'),
  ('momo_number', '"0900 000 000"'),
  ('zalopay_number', '"0900 000 000"')
on conflict (key) do nothing;

insert into public.banners (title, subtitle, image_url, link_url, sort, is_active) values
  ('Flash Sale Cuối Tuần', 'Giảm tới 30% cho KC Free Fire và Robux', '/products/ff-kc.svg', '/flash-sale', 1, true),
  ('Combo Tiết Kiệm', 'ACC + KC trong một đơn, giá tốt hơn 20%', '/products/combo.svg', '/combo', 2, true)
on conflict do nothing;

insert into public.products
  (slug, name, description, type, game, price, sale_price, sale_ends_at, image_url, is_active, is_featured, stock_mode, stock_quantity)
values
  ('ff-acc-500', 'ACC Free Fire | 500 KC + Skin Rồng',
   'Tài khoản Free Fire đã nạp 500 KC, có skin Rồng và bộ trang phục giới hạn. Thông tin đăng nhập được giao ngay sau khi thanh toán.',
   'account', 'freefire', 450000, null, null, '/products/ff-account.svg', true, true, 'unit', 0),
  ('ff-acc-vip', 'ACC Free Fire VIP | Full Skin SS',
   'Tài khoản VIP nhiều skin SS, rank Cao Thủ, đã xác minh email. Giao acc tự động 24/7.',
   'account', 'freefire', 1290000, null, null, '/products/ff-account.svg', true, true, 'unit', 0),
  ('roblox-acc-premium', 'ACC Roblox Premium | 12 tháng',
   'Tài khoản Roblox Premium còn hạn 12 tháng, kèm inventory UGC. Đổi email sau khi nhận.',
   'account', 'roblox', 890000, null, null, '/products/roblox-account.svg', true, false, 'unit', 0),
  ('roblox-acc-limited', 'ACC Roblox Limited | UGC + Robux',
   'Tài khoản có item Limited, 1.200 Robux trong ví. Phù hợp để chơi và sưu tầm.',
   'account', 'roblox', 650000, null, null, '/products/roblox-account.svg', true, false, 'unit', 0),
  ('ff-kc-500', 'KC Free Fire 500',
   'Nạp 500 KC vào UID Free Fire. Xử lý trong 5–15 phút sau khi đơn được xác nhận.',
   'currency', 'freefire', 85000, null, null, '/products/ff-kc.svg', true, true, 'quantity', 200),
  ('ff-kc-1000', 'KC Free Fire 1.000',
   'Nạp 1.000 KC vào UID Free Fire. Flash sale giảm giá trong thời gian giới hạn.',
   'currency', 'freefire', 165000, 149000, now() + interval '3 days', '/products/ff-kc.svg', true, true, 'quantity', 150),
  ('robux-800', 'Robux 800 (Roblox)',
   '800 Robux chuyển vào tài khoản Roblox của bạn. Cần cung cấp username khi nhận hàng.',
   'currency', 'roblox', 195000, null, null, '/products/robux.svg', true, false, 'quantity', 100),
  ('combo-ff-starter', 'Combo FF Khởi Đầu | ACC + 1.000 KC',
   'Trọn bộ tài khoản Free Fire kèm 1.000 KC, tiết kiệm hơn mua lẻ. Giao acc ngay, KC trong 15 phút.',
   'combo', 'freefire', 1290000, null, null, '/products/combo.svg', true, true, 'quantity', 10),
  ('combo-roblox', 'Combo Roblox | ACC Premium + 800 Robux',
   'Tài khoản Roblox Premium 12 tháng kèm 800 Robux. Một đơn, nhận đủ trong ngày.',
   'combo', 'roblox', 1490000, null, null, '/products/combo.svg', true, false, 'quantity', 8)
on conflict (slug) do nothing;

insert into public.product_units (product_id, username, password, note)
select p.id, u.username, u.password, u.note
from public.products p
join (values
  ('ff-acc-500', 'cenna_ff_01', 'Ff#2026a1', 'Đổi mật khẩu ngay sau khi nhận'),
  ('ff-acc-500', 'cenna_ff_02', 'Ff#2026a2', 'Đã xác minh email'),
  ('ff-acc-500', 'cenna_ff_03', 'Ff#2026a3', 'Rank Kim Cương'),
  ('ff-acc-vip', 'cenna_vip_01', 'Vip#2026a1', 'Full skin SS'),
  ('ff-acc-vip', 'cenna_vip_02', 'Vip#2026a2', 'Rank Cao Thủ'),
  ('roblox-acc-premium', 'cenna_rbx_01', 'Rbx#2026a1', 'Premium còn 12 tháng'),
  ('roblox-acc-premium', 'cenna_rbx_02', 'Rbx#2026a2', 'Có inventory UGC'),
  ('roblox-acc-limited', 'cenna_lim_01', 'Lim#2026a1', 'Item Limited'),
  ('roblox-acc-limited', 'cenna_lim_02', 'Lim#2026a2', '1.200 Robux')
) as u(slug, username, password, note) on u.slug = p.slug
where not exists (
  select 1 from public.product_units pu where pu.product_id = p.id and pu.username = u.username
);

insert into public.vouchers (code, discount_type, value, min_order, max_uses, starts_at, ends_at, is_active)
values
  ('WELCOME10', 'percent', 10, 200000, 200, now(), now() + interval '60 days', true),
  ('FLASH50', 'fixed', 50000, 500000, 100, now(), now() + interval '7 days', true)
on conflict (code) do nothing;

-- Local admin account (development only): admin@cenna.shop / Cenna@123456
do $$
declare
  v_admin uuid := '11111111-1111-4111-8111-111111111111';
begin
  if not exists (select 1 from auth.users where id = v_admin) then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      phone, phone_change, phone_change_token, email_change_token_current, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_admin, 'authenticated', 'authenticated',
      'admin@cenna.shop', crypt('Cenna@123456', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"cenna_admin"}'::jsonb,
      now(), now(),
      '', '', '', '', '', '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_admin, v_admin::text,
            jsonb_build_object('sub', v_admin::text, 'email', 'admin@cenna.shop'),
            'email', now(), now(), now());
  end if;

  update public.profiles set role = 'admin', username = 'cenna_admin' where id = v_admin;
end $$;
