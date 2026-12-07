import express from "express";
import { q } from "../db.js";
import { requireAuth, optionalAuth } from "../auth.js";
import { wrap, str, username, bad, notFound, visitorHash } from "../util.js";
import { recordEvent } from "../events.js";

const router = express.Router();

const PROFILE_KEYS = {
  accent: (v) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#9D4EDD"),
  cardStyle: (v) => ["glass", "soft", "flat", "outline"].includes(v) ? v : "glass",
  border: (v) => ["thin", "neon", "none", "double"].includes(v) ? v : "thin",
  glow: (v) => v === true,
  font: (v) => ["Inter", "Space Grotesk", "Poppins", "DM Sans", "JetBrains Mono"].includes(v) ? v : "Inter",
  animation: (v) => ["fade", "slide", "zoom", "none"].includes(v) ? v : "fade",
  background: (v) => ["aurora", "grid", "stars", "none"].includes(v) ? v : "aurora",
  tagline: (v) => (typeof v === "string" ? v.slice(0, 100) : ""),
  cursor: (v) => ["default", "crosshair", "pointer"].includes(v) ? v : "default",
  clickSound: (v) => v === true,
  enterScreen: (v) => v === true,
};

function sanitizeProfile(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  for (const [key, fn] of Object.entries(PROFILE_KEYS)) {
    if (input[key] !== undefined) out[key] = fn(input[key]);
  }
  return out;
}

export async function loadUserProfile(userId) {
  const { rows } = await q("select * from users where id = $1", [userId]);
  if (!rows.length) return null;
  const user = rows[0];
  const [badges, socials, widgets, tracks, likes, decoration] = await Promise.all([
    q(
      `select b.id, b.slug, b.name, b.icon, b.color, b.description, ub.equipped
       from user_badges ub join badges b on b.id = ub.badge_id
       where ub.user_id = $1 and b.hidden = false order by b.id`,
      [userId]
    ),
    q("select id, platform, url, sort_order from social_links where user_id = $1 order by sort_order, id", [userId]),
    q("select id, type, title, config, visible, sort_order from widgets where user_id = $1 order by sort_order, id", [userId]),
    q("select id, title, artist, audio_url, cover_url, lyrics, plays, sort_order from tracks where user_id = $1 order by sort_order, id", [userId]),
    q("select count(*)::int as n from likes where user_id = $1", [userId]),
    user.decoration_slug
      ? q("select slug, name, category, style from decorations where slug = $1", [user.decoration_slug])
      : Promise.resolve({ rows: [] }),
  ]);
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    location: user.location,
    role: user.role,
    published: user.published,
    bannerUrl: user.banner_url,
    decorationSlug: user.decoration_slug,
    decoration: decoration.rows[0] || null,
    profile: user.profile || {},
    views: user.views,
    createdAt: user.created_at,
    badges: badges.rows,
    socials: socials.rows,
    widgets: widgets.rows,
    tracks: tracks.rows,
    likes: likes.rows[0].n,
  };
}

router.get("/me", requireAuth, wrap(async (req, res) => {
  const profile = await loadUserProfile(req.user.id);
  res.json({ profile });
}));

router.put(
  "/me",
  requireAuth,
  wrap(async (req, res) => {
    const b = req.body || {};
    const sets = [];
    const vals = [];
    const push = (col, value) => {
      vals.push(value);
      sets.push(`${col} = $${vals.length}`);
    };
    if (b.displayName !== undefined) push("display_name", str(b.displayName, { min: 1, max: 40, field: "Display name" }));
    if (b.bio !== undefined) push("bio", str(b.bio, { max: 300, field: "Description", optional: true }));
    if (b.location !== undefined) push("location", str(b.location, { max: 60, field: "Location", optional: true }));
    if (b.avatarUrl !== undefined) push("avatar_url", str(b.avatarUrl, { max: 500, field: "Avatar", optional: true }) || null);
    if (b.bannerUrl !== undefined) push("banner_url", str(b.bannerUrl, { max: 500, field: "Banner", optional: true }) || null);
    if (b.decorationSlug !== undefined) {
      const slug = str(b.decorationSlug, { max: 60, field: "Decoration", optional: true }) || null;
      if (slug) {
        const { rows } = await q("select 1 from decorations where slug = $1", [slug]);
        if (!rows.length) throw bad("Unknown decoration");
      }
      push("decoration_slug", slug);
    }
    if (b.username !== undefined) {
      const name = username(b.username);
      const { rows } = await q("select 1 from users where username = $1 and id <> $2", [name, req.user.id]);
      if (rows.length) throw bad("That username is taken");
      push("username", name);
    }
    if (b.profile !== undefined) {
      const merged = { ...(req.user.profile || {}), ...sanitizeProfile(b.profile) };
      push("profile", JSON.stringify(merged));
    }
    if (!sets.length) throw bad("Nothing to update");
    vals.push(req.user.id);
    const { rows } = await q(`update users set ${sets.join(", ")} where id = $${vals.length} returning *`, vals);
    const profile = await loadUserProfile(rows[0].id);
    res.json({ profile });
  })
);

router.post(
  "/publish",
  requireAuth,
  wrap(async (req, res) => {
    const published = req.body.published === true;
    const { rows } = await q("update users set published = $1 where id = $2 returning published", [published, req.user.id]);
    res.json({ published: rows[0].published });
  })
);

router.get(
  "/activity",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      "select type, ref, device, created_at from events where user_id = $1 order by created_at desc limit 8",
      [req.user.id]
    );
    res.json({ activity: rows });
  })
);

router.get(
  "/u/:username",
  optionalAuth,
  wrap(async (req, res) => {
    const { rows } = await q("select * from users where username = $1", [req.params.username.toLowerCase()]);
    if (!rows.length) throw notFound("Profile not found");
    const target = rows[0];
    const isOwner = req.user && req.user.id === target.id;
    const isAdmin = req.user && req.user.role === "admin";
    if (!target.published && !isOwner && !isAdmin) throw notFound("This profile is not published yet");
    if (target.banned) throw notFound("Profile not found");

    const profile = await loadUserProfile(target.id);
    const visitor = visitorHash(req);
    const liked = await q("select 1 from likes where user_id = $1 and visitor = $2", [target.id, visitor]);

    if (!isOwner) {
      await q("update users set views = views + 1 where id = $1", [target.id]);
      await recordEvent(target.id, req, "view");
      profile.views += 1;
    }
    res.json({ profile, liked: liked.rows.length > 0, isOwner: !!isOwner, visitorToken: visitor.slice(0, 12) });
  })
);

router.post(
  "/u/:username/like",
  wrap(async (req, res) => {
    const { rows } = await q("select id from users where username = $1 and published = true", [req.params.username.toLowerCase()]);
    if (!rows.length) throw notFound("Profile not found");
    const userId = rows[0].id;
    const visitor = visitorHash(req);
    const existing = await q("select id from likes where user_id = $1 and visitor = $2", [userId, visitor]);
    if (existing.rows.length) {
      await q("delete from likes where id = $1", [existing.rows[0].id]);
    } else {
      await q("insert into likes (user_id, visitor) values ($1,$2)", [userId, visitor]);
      await recordEvent(userId, req, "like");
    }
    const count = await q("select count(*)::int as n from likes where user_id = $1", [userId]);
    res.json({ liked: existing.rows.length === 0, likes: count.rows[0].n });
  })
);

router.post(
  "/u/:username/event",
  wrap(async (req, res) => {
    const { rows } = await q("select id from users where username = $1 and published = true", [req.params.username.toLowerCase()]);
    if (!rows.length) throw notFound("Profile not found");
    const type = String(req.body.type || "");
    const ref = req.body.ref ? String(req.body.ref) : null;
    if (!["link_click", "widget_click", "music_play"].includes(type)) throw bad("Unknown event type");
    await recordEvent(rows[0].id, req, type, ref);
    res.json({ ok: true });
  })
);

export default router;
