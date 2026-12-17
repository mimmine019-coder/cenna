-- ĐỎ NHẠY FF schema. Idempotent so it can run on every deploy.

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand text NOT NULL,
  platform text NOT NULL CHECK (platform IN ('ios', 'android')),
  category text NOT NULL CHECK (category IN ('phone', 'tablet')),
  model text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  screen_inches numeric(4, 2) NOT NULL,
  resolution text NOT NULL,
  refresh_rate integer NOT NULL,
  chip_tier integer NOT NULL DEFAULT 3,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (model, platform)
);

CREATE INDEX IF NOT EXISTS devices_brand_idx ON devices (brand);
CREATE INDEX IF NOT EXISTS devices_platform_category_idx ON devices (platform, category);

CREATE TABLE IF NOT EXISTS presets (
  key text PRIMARY KEY,
  label text NOT NULL,
  description text NOT NULL,
  config jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS algorithm_settings (
  id integer PRIMARY KEY DEFAULT 1,
  weights jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users (id) ON DELETE CASCADE,
  device_label text NOT NULL,
  platform text NOT NULL,
  category text NOT NULL,
  model_input text NOT NULL,
  preset_key text NOT NULL,
  params jsonb NOT NULL,
  fire_button jsonb NOT NULL,
  hud jsonb NOT NULL,
  device_profile jsonb NOT NULL,
  is_favorite boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS configs_user_idx ON configs (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users (id) ON DELETE SET NULL,
  platform text NOT NULL,
  category text NOT NULL,
  model_input text NOT NULL,
  preset_key text NOT NULL,
  resolved_source text NOT NULL,
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS generations_created_idx ON generations (created_at DESC);

CREATE TABLE IF NOT EXISTS error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level text NOT NULL DEFAULT 'error',
  message text NOT NULL,
  detail text,
  path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_content (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
