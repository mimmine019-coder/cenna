import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://cenna:cenna_dev_password@db:5432/cenna",
  max: 10,
});

export const q = (text, params) => pool.query(text, params);

export const UPLOAD_DIR = process.env.UPLOAD_DIR || "/data/uploads";

const SCHEMA = `
create table if not exists users (
  id serial primary key,
  email text unique not null,
  password_hash text not null,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text not null default '',
  location text not null default '',
  role text not null default 'user',
  banned boolean not null default false,
  email_verified boolean not null default false,
  published boolean not null default false,
  profile jsonb not null default '{}'::jsonb,
  decoration_slug text,
  banner_url text,
  views integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  user_id integer not null references users(id) on delete cascade,
  user_agent text,
  ip text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists password_resets (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists badges (
  id serial primary key,
  slug text unique not null,
  name text not null,
  icon text not null default 'Crown',
  color text not null default '#9D4EDD',
  description text not null default '',
  hidden boolean not null default false
);

create table if not exists user_badges (
  user_id integer not null references users(id) on delete cascade,
  badge_id integer not null references badges(id) on delete cascade,
  equipped boolean not null default false,
  granted_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table if not exists decorations (
  id serial primary key,
  slug text unique not null,
  name text not null,
  category text not null default 'frames',
  style jsonb not null default '{}'::jsonb,
  description text not null default ''
);

create table if not exists banners (
  id serial primary key,
  title text not null,
  category text not null default 'abstract',
  image_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists social_links (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  platform text not null,
  url text not null,
  sort_order integer not null default 0
);

create table if not exists widgets (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  type text not null,
  title text not null default '',
  config jsonb not null default '{}'::jsonb,
  visible boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists tracks (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  title text not null,
  artist text not null default '',
  audio_url text not null,
  cover_url text,
  lyrics text not null default '',
  plays integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists templates (
  id serial primary key,
  name text not null,
  owner_id integer references users(id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists template_favorites (
  user_id integer not null references users(id) on delete cascade,
  template_id integer not null references templates(id) on delete cascade,
  primary key (user_id, template_id)
);

create table if not exists folders (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists images (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  folder_id integer references folders(id) on delete set null,
  name text not null,
  url text not null,
  mime text not null default '',
  size integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id bigserial primary key,
  user_id integer not null references users(id) on delete cascade,
  type text not null,
  ref text,
  device text,
  country text,
  visitor text,
  created_at timestamptz not null default now()
);
create index if not exists events_user_time on events(user_id, created_at desc);
create index if not exists events_type on events(user_id, type);

create table if not exists likes (
  id serial primary key,
  user_id integer not null references users(id) on delete cascade,
  visitor text not null,
  created_at timestamptz not null default now(),
  unique (user_id, visitor)
);

create table if not exists reports (
  id serial primary key,
  reporter_id integer references users(id) on delete set null,
  target_type text not null default 'profile',
  target_id integer,
  target_label text not null default '',
  reason text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id serial primary key,
  user_id integer references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

create table if not exists github_connections (
  id integer primary key,
  token_enc text,
  repo text,
  owner text,
  status text not null default 'disconnected',
  last_sync timestamptz,
  last_error text,
  updated_at timestamptz not null default now()
);

create table if not exists sync_log (
  id serial primary key,
  action text not null,
  status text not null,
  detail text,
  created_at timestamptz not null default now()
);
`;

const DECORATIONS = [
  ["aurora-ring", "Aurora Ring", "frames", { ring: "conic-gradient(from 0deg,#9D4EDD,#22D3EE,#9D4EDD)", glow: "#9D4EDD", icon: "Sparkles" }, "Slowly rotating violet-cyan ring."],
  ["neon-frame", "Neon Frame", "frames", { ring: "linear-gradient(135deg,#8B5CF6,#F472B6)", glow: "#8B5CF6", icon: "Zap" }, "Hot pink to violet gradient frame."],
  ["cyber-grid", "Cyber Grid", "frames", { ring: "conic-gradient(from 90deg,#22D3EE,#0EA5E9,#22D3EE)", glow: "#22D3EE", icon: "Cpu" }, "Cyan circuit inspired frame."],
  ["royal-crown", "Royal Crown", "special", { ring: "linear-gradient(135deg,#FACC15,#B45309)", glow: "#FACC15", icon: "Crown" }, "Golden crown decoration for the owner."],
  ["verified-star", "Verified Star", "special", { ring: "linear-gradient(135deg,#22D3EE,#6366F1)", glow: "#22D3EE", icon: "BadgeCheck" }, "A calm verified blue ring."],
  ["pulse-glow", "Pulse Glow", "glow", { ring: "solid", glow: "#9D4EDD", pulse: true, icon: "Heart" }, "Soft violet pulse behind your avatar."],
  ["emerald-pulse", "Emerald Pulse", "glow", { ring: "solid", glow: "#34D399", pulse: true, icon: "Leaf" }, "Green breathing glow."],
  ["rose-glow", "Rose Glow", "glow", { ring: "solid", glow: "#FB7185", pulse: true, icon: "Flower2" }, "Warm rose glow effect."],
  ["orbit", "Orbit", "animated", { ring: "conic-gradient(from 0deg,#22D3EE,transparent 40%,#22D3EE)", glow: "#22D3EE", spin: true, icon: "Orbit" }, "A single arc orbiting your avatar."],
  ["spectrum-spin", "Spectrum Spin", "animated", { ring: "conic-gradient(from 0deg,#9D4EDD,#22D3EE,#F472B6,#FACC15,#9D4EDD)", glow: "#A855F7", spin: true, icon: "Palette" }, "Full spectrum rotating ring."],
  ["comet", "Comet Trail", "animated", { ring: "conic-gradient(from 45deg,#F472B6,transparent 55%,#F472B6)", glow: "#F472B6", spin: true, icon: "Rocket" }, "Pink comet tail circling."],
  ["shadow-flame", "Shadow Flame", "effects", { ring: "solid", glow: "#F97316", pulse: true, icon: "Flame" }, "Flickering ember aura."],
  ["frost", "Frost Aura", "effects", { ring: "solid", glow: "#7DD3FC", pulse: true, icon: "Snowflake" }, "Cool icy halo."],
  ["hologram", "Hologram", "effects", { ring: "linear-gradient(160deg,#22D3EE,#A855F7)", glow: "#22D3EE", shimmer: true, icon: "Layers" }, "Shimmering holographic edge."],
  ["sakura", "Sakura Season", "seasonal", { ring: "linear-gradient(135deg,#F9A8D4,#FBCFE8)", glow: "#F472B6", icon: "Flower" }, "Spring sakura frame."],
  ["winter", "Winter Lights", "seasonal", { ring: "conic-gradient(from 0deg,#BAE6FD,#E0F2FE,#BAE6FD)", glow: "#7DD3FC", spin: true, icon: "Snowflake" }, "Holiday lights ring."],
  ["halloween", "Hallow Night", "seasonal", { ring: "linear-gradient(135deg,#F97316,#7C3AED)", glow: "#F97316", icon: "Moon" }, "Pumpkin violet seasonal frame."],
  ["minimal-line", "Minimal Line", "frames", { ring: "solid", glow: "#94A3B8", icon: "Minus" }, "Thin neutral outline."],
];

const BADGES = [
  ["verified", "Verified", "BadgeCheck", "#22D3EE", "Confirmed identity by the CENNA team."],
  ["developer", "Developer", "Code2", "#8B5CF6", "Built something on the platform."],
  ["creator", "Creator", "Palette", "#F472B6", "Shares original content and templates."],
  ["designer", "Designer", "PenTool", "#FACC15", "Recognised for outstanding design work."],
  ["early-user", "Early User", "Sparkles", "#A78BFA", "Joined during the first season."],
  ["supporter", "Supporter", "Heart", "#FB7185", "Helped the community grow."],
  ["event", "Special Event", "Gift", "#34D399", "Earned during a seasonal event."],
  ["owner", "Owner", "Crown", "#F59E0B", "Platform owner badge."],
];

const BANNER_THEMES = [
  ["Neon Skyline", "neon", ["#1e1b4b", "#7c3aed", "#22d3ee"]],
  ["Violet Dusk", "abstract", ["#0f0720", "#4c1d95", "#9d4edd"]],
  ["Anime Sunset", "anime", ["#2e1065", "#be185d", "#fb923c"]],
  ["Deep Space", "abstract", ["#020617", "#1e1b4b", "#312e81"]],
  ["Cyber City", "neon", ["#020617", "#0e7490", "#a855f7"]],
  ["Sakura Dream", "anime", ["#1f0a1e", "#9d174d", "#fbcfe8"]],
  ["Emerald Night", "nature", ["#022c22", "#065f46", "#34d399"]],
  ["Midnight Ocean", "nature", ["#020617", "#0c4a6e", "#38bdf8"]],
  ["Minimal Mono", "minimal", ["#0a0a0a", "#262626", "#737373"]],
  ["Golden Hour", "abstract", ["#1c1917", "#b45309", "#fbbf24"]],
  ["Frost Peaks", "seasonal", ["#0b1220", "#1e40af", "#bae6fd"]],
  ["Hallow Night", "seasonal", ["#170a1f", "#7c2d12", "#f97316"]],
];

const TEMPLATES = [
  ["Neon Minimal", { accent: "#9D4EDD", cardStyle: "glass", border: "thin", glow: true, font: "Inter", animation: "fade", background: "aurora" }],
  ["Cyber Punk", { accent: "#22D3EE", cardStyle: "glass", border: "neon", glow: true, font: "Space Grotesk", animation: "slide", background: "grid" }],
  ["Soft Sakura", { accent: "#F472B6", cardStyle: "soft", border: "thin", glow: false, font: "Inter", animation: "fade", background: "aurora" }],
  ["Monochrome", { accent: "#94A3B8", cardStyle: "flat", border: "none", glow: false, font: "Inter", animation: "none", background: "none" }],
];

function bannerSvg([a, b, c], seed) {
  const blobs = [];
  for (let i = 0; i < 4; i++) {
    const cx = 60 + ((seed * 137 + i * 233) % 1080);
    const cy = 40 + ((seed * 89 + i * 151) % 300);
    const r = 120 + ((seed * 53 + i * 67) % 160);
    blobs.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? c : b}" opacity="${0.25 + (i % 3) * 0.08}"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="60"/></filter></defs>
<rect width="1200" height="400" fill="url(#g)"/>
<g filter="url(#blur)">${blobs.join("")}</g>
<g opacity="0.18" stroke="#ffffff" stroke-width="1">${Array.from({ length: 14 }, (_, i) => `<line x1="${i * 90}" y1="0" x2="${i * 90 + 160}" y2="400"/>`).join("")}</g>
</svg>`;
}

function coverSvg(title, index) {
  const palettes = [["#1e1b4b", "#9d4edd", "#22d3ee"], ["#0f172a", "#db2777", "#f59e0b"], ["#052e2b", "#0d9488", "#a3e635"]];
  const [a, b, c] = palettes[index % palettes.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="600" height="600" fill="url(#g)"/>
<circle cx="300" cy="300" r="190" fill="none" stroke="${c}" stroke-width="2" opacity="0.5"/>
<circle cx="300" cy="300" r="120" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.25"/>
<text x="300" y="320" text-anchor="middle" font-family="Inter,sans-serif" font-size="34" font-weight="700" fill="#ffffff" opacity="0.9">${title.slice(0, 18)}</text>
</svg>`;
}

function writeWav(file, seconds = 14, sampleRate = 22050) {
  const frames = seconds * sampleRate;
  const data = Buffer.alloc(frames * 2);
  const notes = [220, 277.18, 329.63, 440];
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate;
    let v = 0;
    notes.forEach((f, k) => {
      v += Math.sin(2 * Math.PI * f * t) * (0.16 / (k + 1));
    });
    const env = Math.min(1, t / 1.2) * Math.min(1, (seconds - t) / 1.5);
    const sample = Math.max(-1, Math.min(1, v * env * (0.7 + 0.3 * Math.sin(2 * Math.PI * 0.15 * t))));
    data.writeInt16LE(Math.round(sample * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, data]));
}

function ensureLibrary() {
  const dir = path.join(UPLOAD_DIR, "library");
  fs.mkdirSync(dir, { recursive: true });
  BANNER_THEMES.forEach((theme, i) => {
    const file = path.join(dir, `banner-${i + 1}.svg`);
    if (!fs.existsSync(file)) fs.writeFileSync(file, bannerSvg(theme[2], i + 1));
  });
  ["Cenna Theme", "Night Drive", "Soft Horizon"].forEach((title, i) => {
    const file = path.join(dir, `cover-${i + 1}.svg`);
    if (!fs.existsSync(file)) fs.writeFileSync(file, coverSvg(title, i));
  });
  const wav = path.join(dir, "cenna-theme.wav");
  if (!fs.existsSync(wav)) writeWav(wav);
}

async function seed() {
  for (const [slug, name, icon, color, description] of BADGES) {
    await q(
      `insert into badges (slug, name, icon, color, description) values ($1,$2,$3,$4,$5)
       on conflict (slug) do update set name = excluded.name, icon = excluded.icon, color = excluded.color, description = excluded.description`,
      [slug, name, icon, color, description]
    );
  }
  for (const [slug, name, category, style, description] of DECORATIONS) {
    await q(
      `insert into decorations (slug, name, category, style, description) values ($1,$2,$3,$4,$5)
       on conflict (slug) do update set name = excluded.name, category = excluded.category, style = excluded.style, description = excluded.description`,
      [slug, name, category, JSON.stringify(style), description]
    );
  }
  const { rows: bannerCount } = await q("select count(*)::int as n from banners");
  if (bannerCount[0].n === 0) {
    for (let i = 0; i < BANNER_THEMES.length; i++) {
      const [title, category] = BANNER_THEMES[i];
      await q("insert into banners (title, category, image_url) values ($1,$2,$3)", [title, category, `/uploads/library/banner-${i + 1}.svg`]);
    }
  }
  const { rows: tplCount } = await q("select count(*)::int as n from templates where owner_id is null");
  if (tplCount[0].n === 0) {
    for (const [name, config] of TEMPLATES) {
      await q("insert into templates (name, owner_id, config, is_public) values ($1,null,$2,true)", [name, JSON.stringify(config)]);
    }
  }
  await q(`insert into site_settings (key, value) values ('site', $1) on conflict (key) do nothing`, [
    JSON.stringify({ name: "CENNA PROFILE", tagline: "Customize • Connect • Share", allowSignups: true, footerNote: "100% Free" }),
  ]);
  await q(`insert into github_connections (id, status) values (1, 'disconnected') on conflict (id) do nothing`);

  // Admin account
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@cenna.profile").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "CennaAdmin123!";
  const { rows: adminRows } = await q("select id from users where email = $1", [adminEmail]);
  if (adminRows.length === 0) {
    const hash = await bcrypt.hash(adminPassword, 10);
    const { rows } = await q(
      `insert into users (email, password_hash, username, display_name, role, email_verified, published, bio, location, banner_url, decoration_slug, profile)
       values ($1,$2,'cenna',$3,'admin',true,true,$4,$5,$6,$7,$8) returning id`,
      [
        adminEmail,
        hash,
        "Cenna",
        "Welcome to CENNA PROFILE ✨ Everything is free, forever.",
        "Vietnam",
        "/uploads/library/banner-2.svg",
        "royal-crown",
        JSON.stringify({ accent: "#9D4EDD", cardStyle: "glass", border: "thin", glow: true, font: "Inter", animation: "fade", background: "aurora", tagline: "Customize • Connect • Share", cursor: "default", clickSound: false, enterScreen: true }),
      ]
    );
    const id = rows[0].id;
    for (const slug of ["owner", "verified", "creator", "developer", "early-user"]) {
      await q(
        `insert into user_badges (user_id, badge_id, equipped) select $1, id, true from badges where slug = $2 on conflict do nothing`,
        [id, slug]
      );
    }
    for (const [platform, url] of [["discord", "https://discord.com"], ["github", "https://github.com"], ["youtube", "https://youtube.com"]]) {
      await q("insert into social_links (user_id, platform, url, sort_order) values ($1,$2,$3,$4)", [id, platform, url, 0]);
    }
    await q(
      `insert into widgets (user_id, type, title, config, sort_order) values
       ($1,'discord','Discord', $2, 0), ($1,'custom','About this page', $3, 1)`,
      [id, JSON.stringify({ server: "cenna" }), JSON.stringify({ text: "CENNA PROFILE is a free profile platform. No premium locks — every decoration, badge and widget is free." })]
    );
    await q(
      `insert into tracks (user_id, title, artist, audio_url, cover_url, lyrics, sort_order)
       values ($1,'Cenna Theme','Zyo Music','/uploads/library/cenna-theme.wav','/uploads/library/cover-1.svg',$2,0)`,
      [id, "Welcome to CENNA PROFILE\nEverything here is free\nCustomize, connect, share"]
    );
  }
}

export async function initDb() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  let lastErr;
  for (let i = 0; i < 40; i++) {
    try {
      await pool.query("select 1");
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  if (lastErr) throw lastErr;
  await pool.query(SCHEMA);
  ensureLibrary();
  await seed();
}
