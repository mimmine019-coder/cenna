import bcrypt from 'bcryptjs'
import { pool, q } from './db.js'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_code TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  status TEXT NOT NULL DEFAULT 'active',
  email_verified BOOLEAN NOT NULL DEFAULT false,
  session_version INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

CREATE SEQUENCE IF NOT EXISTS user_code_seq START 102938;

CREATE TABLE IF NOT EXISTS wallets (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance_cents BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS games (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  item_label TEXT NOT NULL,
  accent TEXT NOT NULL DEFAULT '#3b82f6',
  emoji TEXT NOT NULL DEFAULT '🎮',
  tagline TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS packages (
  id SERIAL PRIMARY KEY,
  game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  vnd INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  items INTEGER NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  sort INTEGER NOT NULL DEFAULT 0,
  UNIQUE (game_id, vnd)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id INTEGER NOT NULL REFERENCES games(id),
  package_id INTEGER NOT NULL REFERENCES packages(id),
  game_name TEXT NOT NULL,
  package_label TEXT NOT NULL,
  item_label TEXT NOT NULL,
  items INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  player_id TEXT NOT NULL,
  player_extra TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reject_reason TEXT,
  processed_by UUID REFERENCES users(id),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at DESC);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  amount_cents BIGINT NOT NULL,
  balance_before BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  reason TEXT,
  actor_id UUID REFERENCES users(id),
  order_code TEXT,
  task_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wallet_tx_user_idx ON wallet_transactions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS account_locks (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  duration_label TEXT NOT NULL,
  locked_by UUID REFERENCES users(id),
  locked_by_email TEXT,
  locked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unlock_at TIMESTAMPTZ,
  unlocked_at TIMESTAMPTZ,
  unlocked_by UUID REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS partner_tokens (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  last_used_ip TEXT
);

CREATE TABLE IF NOT EXISTS partner_events (
  id SERIAL PRIMARY KEY,
  token_id INTEGER REFERENCES partner_tokens(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS task_rewards (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  task_ref TEXT UNIQUE NOT NULL,
  reward_cents BIGINT NOT NULL,
  token_id INTEGER REFERENCES partner_tokens(id) ON DELETE SET NULL,
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  detail TEXT,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id SERIAL PRIMARY KEY,
  email TEXT,
  ip TEXT,
  success BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth_codes (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  purpose TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS auth_codes_user_idx ON auth_codes (user_id, purpose, used);
`

const PRICES = [
  [20000, 70],
  [50000, 176],
  [100000, 353],
  [200000, 707],
  [500000, 1767],
  [1000000, 3534],
  [2000000, 7068],
  [5000000, 17671],
]

const ITEMS = {
  'fc-mobile-vn': [40, 102, 204, 408, 1020, 2090, 4180, null],
  'lien-quan': [40, 102, 204, 408, 1020, 2090, 4180, null],
  'free-fire': [113, 283, 566, 1132, 2830, 5750, 11500, null],
  'delta-force': [80, 200, 410, 820, 2050, 4400, 9000, 22500],
  'fc-online-pc': [40, 102, 204, 408, 1020, 2090, 4180, null],
  'fc-online-m': [40, 102, 204, 408, 1020, 2090, 4180, null],
}

const GAMES = [
  {
    slug: 'fc-mobile-vn',
    name: 'FC Mobile VN',
    short_name: 'FC Mobile',
    item_label: 'FC Points',
    accent: '#22d3ee',
    emoji: '⚽',
    tagline: 'Nạp FC Points vào tài khoản FC Mobile Việt Nam.',
  },
  {
    slug: 'lien-quan',
    name: 'Liên Quân Mobile',
    short_name: 'Liên Quân',
    item_label: 'Quân huy',
    accent: '#a855f7',
    emoji: '⚔️',
    tagline: 'Quân huy chính hãng, vào ví ngay sau khi Admin duyệt.',
  },
  {
    slug: 'free-fire',
    name: 'Free Fire',
    short_name: 'Free Fire',
    item_label: 'KC',
    accent: '#f97316',
    emoji: '🔥',
    tagline: 'Nạp KC Free Fire nhanh, đúng tỉ lệ.',
  },
  {
    slug: 'delta-force',
    name: 'Delta Force',
    short_name: 'Delta Force',
    item_label: 'Delta Coins',
    accent: '#22c55e',
    emoji: '🎯',
    tagline: 'Delta Coins — có gói 5.000.000đ độc quyền.',
  },
  {
    slug: 'fc-online-pc',
    name: 'FC Online (VN) – PC',
    short_name: 'FC Online PC',
    item_label: 'FC',
    accent: '#3b82f6',
    emoji: '🖥️',
    tagline: 'Nạp FC cho FC Online trên PC.',
  },
  {
    slug: 'fc-online-m',
    name: 'FC Online M (VN) – Mobile',
    short_name: 'FC Online M',
    item_label: 'MC',
    accent: '#ec4899',
    emoji: '📱',
    tagline: 'Nạp MC cho FC Online M trên điện thoại.',
  },
]

export async function initDb() {
  await pool.query(SCHEMA)

  for (const [index, game] of GAMES.entries()) {
    const res = await q(
      `INSERT INTO games (slug, name, short_name, item_label, accent, emoji, tagline, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (slug) DO NOTHING
       RETURNING id`,
      [
        game.slug,
        game.name,
        game.short_name,
        game.item_label,
        game.accent,
        game.emoji,
        game.tagline,
        index,
      ]
    )
    if (!res.rowCount) continue

    const items = ITEMS[game.slug]
    for (const [i, [vnd, cents]] of PRICES.entries()) {
      if (items[i] == null) continue
      await q(
        `INSERT INTO packages (game_id, vnd, amount_cents, items, sort)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (game_id, vnd) DO NOTHING`,
        [res.rows[0].id, vnd, cents, items[i], i]
      )
    }
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'mimmine019@gmail.com')
    .trim()
    .toLowerCase()
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || ''

  const existing = await q('SELECT id, password_hash FROM users WHERE email=$1', [
    adminEmail,
  ])

  if (!existing.rowCount) {
    const hash = await bcrypt.hash(adminPassword || `admin-${Date.now()}`, 10)
    const created = await q(
      `INSERT INTO users (user_code, email, password_hash, display_name, role, email_verified)
       VALUES ($1,$2,$3,$4,'admin',true)
       RETURNING id`,
      ['CN000001', adminEmail, hash, 'Cenna Admin']
    )
    await q('INSERT INTO wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [
      created.rows[0].id,
    ])
    console.log('[db] seeded admin account', adminEmail)
  } else if (adminPassword) {
    // Keep the dashboard-managed seed password authoritative across restarts.
    const ok = await bcrypt.compare(adminPassword, existing.rows[0].password_hash)
    if (!ok) {
      const hash = await bcrypt.hash(adminPassword, 10)
      await q(
        `UPDATE users SET password_hash=$1, role='admin', email_verified=true WHERE id=$2`,
        [hash, existing.rows[0].id]
      )
      console.log('[db] synced admin password from environment')
    }
  }
}
