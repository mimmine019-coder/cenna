import express from "express";
import { q } from "../db.js";
import { requireAuth } from "../auth.js";
import { wrap, str, bad, notFound, intId, oneOf } from "../util.js";

const router = express.Router();

const PLATFORMS = ["discord", "tiktok", "youtube", "instagram", "github", "spotify", "roblox", "x", "website"];

/* ---------------- Decorations ---------------- */

router.get(
  "/decorations",
  wrap(async (req, res) => {
    const search = String(req.query.q || "").trim();
    const category = String(req.query.category || "all");
    const params = [];
    let where = "where 1=1";
    if (search) {
      params.push(`%${search}%`);
      where += ` and (name ilike $${params.length} or description ilike $${params.length})`;
    }
    if (category !== "all") {
      params.push(category);
      where += ` and category = $${params.length}`;
    }
    const { rows } = await q(`select id, slug, name, category, style, description from decorations ${where} order by id`, params);
    const cats = await q("select distinct category from decorations order by category");
    res.json({ decorations: rows, categories: cats.rows.map((r) => r.category) });
  })
);

router.post(
  "/decorations/equip",
  requireAuth,
  wrap(async (req, res) => {
    const slug = str(req.body.slug, { min: 2, max: 60, field: "Decoration" });
    const { rows } = await q("select slug from decorations where slug = $1", [slug]);
    if (!rows.length) throw notFound("Decoration not found");
    await q("update users set decoration_slug = $1 where id = $2", [slug, req.user.id]);
    res.json({ decorationSlug: slug });
  })
);

router.delete(
  "/decorations/equip",
  requireAuth,
  wrap(async (req, res) => {
    await q("update users set decoration_slug = null where id = $1", [req.user.id]);
    res.json({ decorationSlug: null });
  })
);

/* ---------------- Badges ---------------- */

router.get(
  "/badges",
  wrap(async (req, res) => {
    const { rows } = await q("select id, slug, name, icon, color, description from badges where hidden = false order by id");
    res.json({ badges: rows });
  })
);

router.get(
  "/badges/mine",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      `select b.id, b.slug, b.name, b.icon, b.color, b.description, ub.equipped, ub.granted_at
       from user_badges ub join badges b on b.id = ub.badge_id
       where ub.user_id = $1 and b.hidden = false order by b.id`,
      [req.user.id]
    );
    res.json({ badges: rows });
  })
);

router.post(
  "/badges/:id/equip",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const equipped = req.body.equipped === true;
    const owns = await q("select 1 from user_badges where user_id = $1 and badge_id = $2", [req.user.id, id]);
    if (!owns.rows.length) throw bad("You do not own this badge");
    if (equipped) {
      const count = await q("select count(*)::int as n from user_badges where user_id = $1 and equipped = true", [req.user.id]);
      if (count.rows[0].n >= 6) throw bad("You can display up to 6 badges at once");
    }
    await q("update user_badges set equipped = $1 where user_id = $2 and badge_id = $3", [equipped, req.user.id, id]);
    res.json({ ok: true, equipped });
  })
);

/* ---------------- Banners ---------------- */

router.get(
  "/banners",
  wrap(async (req, res) => {
    const search = String(req.query.q || "").trim();
    const category = String(req.query.category || "all");
    const params = [];
    let where = "where 1=1";
    if (search) {
      params.push(`%${search}%`);
      where += ` and title ilike $${params.length}`;
    }
    if (category !== "all") {
      params.push(category);
      where += ` and category = $${params.length}`;
    }
    const { rows } = await q(`select id, title, category, image_url from banners ${where} order by id`, params);
    const cats = await q("select distinct category from banners order by category");
    res.json({ banners: rows, categories: cats.rows.map((r) => r.category) });
  })
);

/* ---------------- Templates ---------------- */

router.get(
  "/templates",
  requireAuth,
  wrap(async (req, res) => {
    const search = String(req.query.q || "").trim();
    const params = [req.user.id];
    let where = "(t.is_public = true or t.owner_id = $1)";
    if (search) {
      params.push(`%${search}%`);
      where += ` and t.name ilike $${params.length}`;
    }
    if (req.query.mine === "1") where += " and t.owner_id = $1";
    if (req.query.favorite === "1") where += " and f.user_id is not null";
    const { rows } = await q(
      `select t.id, t.name, t.config, t.is_public, t.owner_id, t.created_at,
              u.username as owner_username, (f.user_id is not null) as favorite
       from templates t
       left join users u on u.id = t.owner_id
       left join template_favorites f on f.template_id = t.id and f.user_id = $1
       where ${where} order by t.id`,
      params
    );
    res.json({ templates: rows });
  })
);

router.post(
  "/templates",
  requireAuth,
  wrap(async (req, res) => {
    const name = str(req.body.name, { min: 2, max: 40, field: "Template name" });
    const isPublic = req.body.isPublic === true;
    const { rows: me } = await q("select profile, banner_url, decoration_slug from users where id = $1", [req.user.id]);
    const config = {
      profile: me[0].profile || {},
      bannerUrl: me[0].banner_url,
      decorationSlug: me[0].decoration_slug,
    };
    const { rows } = await q(
      "insert into templates (name, owner_id, config, is_public) values ($1,$2,$3,$4) returning *",
      [name, req.user.id, JSON.stringify(config), isPublic]
    );
    res.status(201).json({ template: rows[0] });
  })
);

router.put(
  "/templates/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows: owned } = await q("select 1 from templates where id = $1 and owner_id = $2", [id, req.user.id]);
    if (!owned.length) throw notFound("Template not found");
    const name = str(req.body.name, { min: 2, max: 40, field: "Template name" });
    const isPublic = req.body.isPublic === true;
    const { rows } = await q("update templates set name = $1, is_public = $2 where id = $3 returning *", [name, isPublic, id]);
    res.json({ template: rows[0] });
  })
);

router.delete(
  "/templates/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from templates where id = $1 and owner_id = $2 returning id", [id, req.user.id]);
    if (!rows.length) throw notFound("Template not found");
    res.json({ ok: true });
  })
);

router.post(
  "/templates/:id/favorite",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const exists = await q("select 1 from template_favorites where user_id = $1 and template_id = $2", [req.user.id, id]);
    if (exists.rows.length) {
      await q("delete from template_favorites where user_id = $1 and template_id = $2", [req.user.id, id]);
      return res.json({ favorite: false });
    }
    await q("insert into template_favorites (user_id, template_id) values ($1,$2)", [req.user.id, id]);
    res.json({ favorite: true });
  })
);

router.post(
  "/templates/:id/apply",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q(
      "select * from templates where id = $1 and (is_public = true or owner_id = $2)",
      [id, req.user.id]
    );
    if (!rows.length) throw notFound("Template not found");
    const config = rows[0].config || {};
    const merged = { ...(req.user.profile || {}), ...(config.profile || {}) };
    await q("update users set profile = $1, banner_url = coalesce($2, banner_url), decoration_slug = coalesce($3, decoration_slug) where id = $4", [
      JSON.stringify(merged),
      config.bannerUrl || null,
      config.decorationSlug || null,
      req.user.id,
    ]);
    res.json({ ok: true });
  })
);

/* ---------------- Social links ---------------- */

router.get(
  "/social",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q("select id, platform, url, sort_order from social_links where user_id = $1 order by sort_order, id", [req.user.id]);
    res.json({ links: rows });
  })
);

function validUrl(value) {
  const v = str(value, { min: 4, max: 300, field: "URL" });
  if (!/^https?:\/\/.+\..+/.test(v)) throw bad("URL must start with http:// or https://");
  return v;
}

router.post(
  "/social",
  requireAuth,
  wrap(async (req, res) => {
    const platform = oneOf(req.body.platform, PLATFORMS, "Platform");
    const url = validUrl(req.body.url);
    const { rows: max } = await q("select coalesce(max(sort_order), -1) + 1 as next from social_links where user_id = $1", [req.user.id]);
    const { rows } = await q(
      "insert into social_links (user_id, platform, url, sort_order) values ($1,$2,$3,$4) returning id, platform, url, sort_order",
      [req.user.id, platform, url, max[0].next]
    );
    res.status(201).json({ link: rows[0] });
  })
);

router.put(
  "/social/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const platform = oneOf(req.body.platform, PLATFORMS, "Platform");
    const url = validUrl(req.body.url);
    const { rows } = await q(
      "update social_links set platform = $1, url = $2 where id = $3 and user_id = $4 returning id, platform, url, sort_order",
      [platform, url, id, req.user.id]
    );
    if (!rows.length) throw notFound("Link not found");
    res.json({ link: rows[0] });
  })
);

router.delete(
  "/social/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from social_links where id = $1 and user_id = $2 returning id", [id, req.user.id]);
    if (!rows.length) throw notFound("Link not found");
    res.json({ ok: true });
  })
);

router.post(
  "/social/reorder",
  requireAuth,
  wrap(async (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(intId) : [];
    if (!ids.length) throw bad("No order provided");
    await Promise.all(
      ids.map((id, index) =>
        q("update social_links set sort_order = $1 where id = $2 and user_id = $3", [index, id, req.user.id])
      )
    );
    res.json({ ok: true });
  })
);

export default router;
