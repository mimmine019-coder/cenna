import express from "express";
import fs from "node:fs";
import path from "node:path";
import { q, UPLOAD_DIR } from "../db.js";
import { requireAdmin } from "../auth.js";
import { wrap, str, bad, notFound, intId, oneOf } from "../util.js";
import { uploadImage, urlOf } from "../storage.js";

const router = express.Router();
router.use(requireAdmin);

function removeFile(url) {
  if (!url || !url.startsWith("/uploads/user/")) return;
  fs.promises.unlink(path.join(UPLOAD_DIR, "user", path.basename(url))).catch(() => {});
}

/* ---------------- Overview ---------------- */

router.get(
  "/stats",
  wrap(async (_req, res) => {
    const [users, published, views, likes, events, reports, uploads, tracks, widgets, templates] = await Promise.all([
      q("select count(*)::int as n from users"),
      q("select count(*)::int as n from users where published = true"),
      q("select coalesce(sum(views),0)::int as n from users"),
      q("select count(*)::int as n from likes"),
      q("select count(*)::int as n from events where created_at > now() - interval '7 days'"),
      q("select count(*)::int as n from reports where status = 'open'"),
      q("select count(*)::int as n from images"),
      q("select count(*)::int as n from tracks"),
      q("select count(*)::int as n from widgets"),
      q("select count(*)::int as n from templates"),
    ]);
    res.json({
      users: users.rows[0].n,
      published: published.rows[0].n,
      views: views.rows[0].n,
      likes: likes.rows[0].n,
      events7d: events.rows[0].n,
      openReports: reports.rows[0].n,
      uploads: uploads.rows[0].n,
      tracks: tracks.rows[0].n,
      widgets: widgets.rows[0].n,
      templates: templates.rows[0].n,
    });
  })
);

/* ---------------- Users ---------------- */

router.get(
  "/users",
  wrap(async (req, res) => {
    const search = String(req.query.q || "").trim();
    const params = [];
    let where = "";
    if (search) {
      params.push(`%${search}%`);
      where = `where u.email ilike $1 or u.username ilike $1 or u.display_name ilike $1`;
    }
    const { rows } = await q(
      `select u.id, u.email, u.username, u.display_name, u.role, u.banned, u.published, u.created_at, u.views,
              (select count(*)::int from likes l where l.user_id = u.id) as likes
       from users u ${where} order by u.created_at desc limit 200`,
      params
    );
    res.json({ users: rows });
  })
);

router.patch(
  "/users/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    if (id === req.user.id) throw bad("You cannot change your own admin status here");
    const sets = [];
    const vals = [];
    if (req.body.role !== undefined) {
      const role = oneOf(req.body.role, ["user", "admin"], "Role");
      vals.push(role);
      sets.push(`role = $${vals.length}`);
    }
    if (req.body.banned !== undefined) {
      vals.push(req.body.banned === true);
      sets.push(`banned = $${vals.length}`);
    }
    if (!sets.length) throw bad("Nothing to update");
    vals.push(id);
    const { rows } = await q(`update users set ${sets.join(", ")} where id = $${vals.length} returning id, role, banned`, vals);
    if (!rows.length) throw notFound("User not found");
    if (rows[0].banned) await q("delete from sessions where user_id = $1", [id]);
    res.json({ user: rows[0] });
  })
);

router.delete(
  "/users/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    if (id === req.user.id) throw bad("You cannot delete your own account here");
    const { rows } = await q("delete from users where id = $1 returning id", [id]);
    if (!rows.length) throw notFound("User not found");
    res.json({ ok: true });
  })
);

/* ---------------- Profiles ---------------- */

router.get(
  "/profiles",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select u.id, u.username, u.display_name, u.published, u.views, u.created_at,
              (select count(*)::int from social_links s where s.user_id = u.id) as socials,
              (select count(*)::int from widgets w where w.user_id = u.id) as widgets
       from users u order by u.views desc limit 200`
    );
    res.json({ profiles: rows });
  })
);

router.post(
  "/profiles/:id/publish",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const published = req.body.published === true;
    const { rows } = await q("update users set published = $1 where id = $2 returning id, published", [published, id]);
    if (!rows.length) throw notFound("Profile not found");
    res.json({ profile: rows[0] });
  })
);

/* ---------------- Badges ---------------- */

router.get(
  "/badges",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select b.*, (select count(*)::int from user_badges ub where ub.badge_id = b.id) as grants
       from badges b order by b.id`
    );
    res.json({ badges: rows });
  })
);

router.post(
  "/badges",
  wrap(async (req, res) => {
    const slug = str(req.body.slug, { min: 2, max: 40, field: "Slug" }).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    const name = str(req.body.name, { min: 1, max: 40, field: "Name" });
    const icon = str(req.body.icon || "Crown", { max: 40, field: "Icon" });
    const color = str(req.body.color || "#9D4EDD", { max: 20, field: "Color" });
    const description = str(req.body.description, { max: 200, field: "Description", optional: true });
    const { rows } = await q(
      "insert into badges (slug, name, icon, color, description) values ($1,$2,$3,$4,$5) returning *",
      [slug, name, icon, color, description]
    );
    res.status(201).json({ badge: rows[0] });
  })
);

router.put(
  "/badges/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const name = str(req.body.name, { min: 1, max: 40, field: "Name" });
    const icon = str(req.body.icon || "Crown", { max: 40, field: "Icon" });
    const color = str(req.body.color || "#9D4EDD", { max: 20, field: "Color" });
    const description = str(req.body.description, { max: 200, field: "Description", optional: true });
    const hidden = req.body.hidden === true;
    const { rows } = await q(
      "update badges set name = $1, icon = $2, color = $3, description = $4, hidden = $5 where id = $6 returning *",
      [name, icon, color, description, hidden, id]
    );
    if (!rows.length) throw notFound("Badge not found");
    res.json({ badge: rows[0] });
  })
);

router.delete(
  "/badges/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from badges where id = $1 returning id", [id]);
    if (!rows.length) throw notFound("Badge not found");
    res.json({ ok: true });
  })
);

router.post(
  "/badges/:id/grant",
  wrap(async (req, res) => {
    const badgeId = intId(req.params.id);
    const target = str(req.body.username, { min: 3, max: 40, field: "Username" }).toLowerCase();
    const { rows: users } = await q("select id from users where username = $1", [target]);
    if (!users.length) throw notFound("User not found");
    await q("insert into user_badges (user_id, badge_id, equipped) values ($1,$2,false) on conflict do nothing", [users[0].id, badgeId]);
    await q("insert into notifications (user_id, title, body) values ($1,$2,$3)", [
      users[0].id,
      "New badge unlocked",
      "An administrator granted you a new badge. Open Badges to equip it.",
    ]);
    res.json({ ok: true });
  })
);

router.delete(
  "/users/:userId/badges/:badgeId",
  wrap(async (req, res) => {
    const userId = intId(req.params.userId);
    const badgeId = intId(req.params.badgeId);
    await q("delete from user_badges where user_id = $1 and badge_id = $2", [userId, badgeId]);
    res.json({ ok: true });
  })
);

router.get(
  "/users/:id/badges",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q(
      `select b.id, b.name, b.slug, b.icon, b.color, ub.equipped from user_badges ub
       join badges b on b.id = ub.badge_id where ub.user_id = $1 order by b.id`,
      [id]
    );
    res.json({ badges: rows });
  })
);

/* ---------------- Decorations ---------------- */

router.get(
  "/decorations",
  wrap(async (_req, res) => {
    const { rows } = await q("select * from decorations order by id");
    res.json({ decorations: rows });
  })
);

router.post(
  "/decorations",
  wrap(async (req, res) => {
    const slug = str(req.body.slug, { min: 2, max: 40, field: "Slug" }).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    const name = str(req.body.name, { min: 1, max: 40, field: "Name" });
    const category = oneOf(req.body.category || "frames", ["frames", "effects", "animated", "glow", "special", "seasonal"], "Category");
    const description = str(req.body.description, { max: 200, field: "Description", optional: true });
    const style = {
      ring: typeof req.body.ring === "string" ? req.body.ring.slice(0, 200) : "linear-gradient(135deg,#9D4EDD,#22D3EE)",
      glow: typeof req.body.glow === "string" ? req.body.glow.slice(0, 20) : "#9D4EDD",
      icon: typeof req.body.icon === "string" ? req.body.icon.slice(0, 40) : "Sparkles",
      spin: req.body.spin === true,
      pulse: req.body.pulse === true,
    };
    const { rows } = await q(
      "insert into decorations (slug, name, category, style, description) values ($1,$2,$3,$4,$5) returning *",
      [slug, name, category, JSON.stringify(style), description]
    );
    res.status(201).json({ decoration: rows[0] });
  })
);

router.put(
  "/decorations/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const name = str(req.body.name, { min: 1, max: 40, field: "Name" });
    const category = oneOf(req.body.category || "frames", ["frames", "effects", "animated", "glow", "special", "seasonal"], "Category");
    const description = str(req.body.description, { max: 200, field: "Description", optional: true });
    const style = {
      ring: typeof req.body.ring === "string" ? req.body.ring.slice(0, 200) : "linear-gradient(135deg,#9D4EDD,#22D3EE)",
      glow: typeof req.body.glow === "string" ? req.body.glow.slice(0, 20) : "#9D4EDD",
      icon: typeof req.body.icon === "string" ? req.body.icon.slice(0, 40) : "Sparkles",
      spin: req.body.spin === true,
      pulse: req.body.pulse === true,
    };
    const { rows } = await q(
      "update decorations set name = $1, category = $2, style = $3, description = $4 where id = $5 returning *",
      [name, category, JSON.stringify(style), description, id]
    );
    if (!rows.length) throw notFound("Decoration not found");
    res.json({ decoration: rows[0] });
  })
);

router.delete(
  "/decorations/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("select slug from decorations where id = $1", [id]);
    if (!rows.length) throw notFound("Decoration not found");
    await q("update users set decoration_slug = null where decoration_slug = $1", [rows[0].slug]);
    await q("delete from decorations where id = $1", [id]);
    res.json({ ok: true });
  })
);

/* ---------------- Banners ---------------- */

router.get(
  "/banners",
  wrap(async (_req, res) => {
    const { rows } = await q("select * from banners order by id");
    res.json({ banners: rows });
  })
);

router.post(
  "/banners",
  uploadImage.single("file"),
  wrap(async (req, res) => {
    const title = str(req.body.title, { min: 1, max: 60, field: "Title" });
    const category = oneOf(req.body.category || "abstract", ["anime", "abstract", "neon", "nature", "minimal", "seasonal"], "Category");
    const imageUrl = req.file ? urlOf(req.file) : str(req.body.imageUrl, { min: 4, max: 500, field: "Image URL" });
    const { rows } = await q("insert into banners (title, category, image_url) values ($1,$2,$3) returning *", [title, category, imageUrl]);
    res.status(201).json({ banner: rows[0] });
  })
);

router.put(
  "/banners/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const title = str(req.body.title, { min: 1, max: 60, field: "Title" });
    const category = oneOf(req.body.category || "abstract", ["anime", "abstract", "neon", "nature", "minimal", "seasonal"], "Category");
    const { rows } = await q("update banners set title = $1, category = $2 where id = $3 returning *", [title, category, id]);
    if (!rows.length) throw notFound("Banner not found");
    res.json({ banner: rows[0] });
  })
);

router.delete(
  "/banners/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from banners where id = $1 returning image_url", [id]);
    if (!rows.length) throw notFound("Banner not found");
    removeFile(rows[0].image_url);
    res.json({ ok: true });
  })
);

/* ---------------- Music / widgets / templates ---------------- */

router.get(
  "/music",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select t.id, t.title, t.artist, t.plays, t.audio_url, u.username
       from tracks t join users u on u.id = t.user_id order by t.created_at desc limit 200`
    );
    res.json({ tracks: rows });
  })
);

router.delete(
  "/music/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from tracks where id = $1 returning audio_url, cover_url", [id]);
    if (!rows.length) throw notFound("Track not found");
    removeFile(rows[0].audio_url);
    removeFile(rows[0].cover_url);
    res.json({ ok: true });
  })
);

router.get(
  "/widgets",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select w.id, w.type, w.title, w.visible, u.username from widgets w
       join users u on u.id = w.user_id order by w.id desc limit 300`
    );
    res.json({ widgets: rows });
  })
);

router.delete(
  "/widgets/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from widgets where id = $1 returning id", [id]);
    if (!rows.length) throw notFound("Widget not found");
    res.json({ ok: true });
  })
);

router.get(
  "/templates",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select t.id, t.name, t.is_public, t.created_at, u.username as owner
       from templates t left join users u on u.id = t.owner_id order by t.id desc`
    );
    res.json({ templates: rows });
  })
);

router.patch(
  "/templates/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const isPublic = req.body.isPublic === true;
    const { rows } = await q("update templates set is_public = $1 where id = $2 returning id, is_public", [isPublic, id]);
    if (!rows.length) throw notFound("Template not found");
    res.json({ template: rows[0] });
  })
);

router.delete(
  "/templates/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from templates where id = $1 returning id", [id]);
    if (!rows.length) throw notFound("Template not found");
    res.json({ ok: true });
  })
);

/* ---------------- Reports ---------------- */

router.get(
  "/reports",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select r.*, u.username as reporter from reports r left join users u on u.id = r.reporter_id
       order by r.created_at desc limit 200`
    );
    res.json({ reports: rows });
  })
);

router.patch(
  "/reports/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const status = oneOf(req.body.status, ["open", "reviewing", "resolved", "dismissed"], "Status");
    const { rows } = await q("update reports set status = $1 where id = $2 returning *", [status, id]);
    if (!rows.length) throw notFound("Report not found");
    res.json({ report: rows[0] });
  })
);

/* ---------------- Uploads ---------------- */

router.get(
  "/uploads",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select i.id, i.name, i.url, i.mime, i.size, i.created_at, u.username
       from images i join users u on u.id = i.user_id order by i.created_at desc limit 300`
    );
    res.json({ uploads: rows });
  })
);

router.delete(
  "/uploads/:id",
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from images where id = $1 returning url", [id]);
    if (!rows.length) throw notFound("Image not found");
    removeFile(rows[0].url);
    res.json({ ok: true });
  })
);

/* ---------------- Notifications ---------------- */

router.get(
  "/notifications",
  wrap(async (_req, res) => {
    const { rows } = await q(
      `select n.id, n.title, n.body, n.created_at, u.username from notifications n
       left join users u on u.id = n.user_id where n.user_id is null or u.role = 'admin'
       order by n.created_at desc limit 100`
    );
    res.json({ notifications: rows });
  })
);

router.post(
  "/notifications",
  wrap(async (req, res) => {
    const title = str(req.body.title, { min: 2, max: 80, field: "Title" });
    const body = str(req.body.body, { max: 500, field: "Message", optional: true });
    const target = req.body.userId ? intId(req.body.userId) : null;
    if (target) {
      const { rows } = await q("select 1 from users where id = $1", [target]);
      if (!rows.length) throw notFound("User not found");
      await q("insert into notifications (user_id, title, body) values ($1,$2,$3)", [target, title, body]);
    } else {
      await q("insert into notifications (user_id, title, body) select id, $1, $2 from users", [title, body]);
    }
    res.status(201).json({ ok: true });
  })
);

/* ---------------- Settings ---------------- */

router.get(
  "/settings",
  wrap(async (_req, res) => {
    const { rows } = await q("select value from site_settings where key = 'site'");
    res.json({ settings: rows[0]?.value || {} });
  })
);

router.put(
  "/settings",
  wrap(async (req, res) => {
    const settings = {
      name: str(req.body.name || "CENNA PROFILE", { min: 2, max: 40, field: "Site name" }),
      tagline: str(req.body.tagline, { max: 100, field: "Tagline", optional: true }),
      footerNote: str(req.body.footerNote, { max: 60, field: "Footer note", optional: true }),
      allowSignups: req.body.allowSignups !== false,
    };
    await q(
      `insert into site_settings (key, value) values ('site', $1)
       on conflict (key) do update set value = excluded.value`,
      [JSON.stringify(settings)]
    );
    res.json({ settings });
  })
);

export default router;
