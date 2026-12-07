import express from "express";
import { q } from "../db.js";
import { requireAuth } from "../auth.js";
import { wrap, str, bad, notFound, intId, oneOf } from "../util.js";

const router = express.Router();

export const WIDGET_TYPES = ["music", "discord", "spotify", "roblox", "youtube", "github", "social", "text", "image"];

function sanitizeConfig(type, input) {
  const cfg = input && typeof input === "object" ? input : {};
  const pick = (key, max = 200) => (typeof cfg[key] === "string" ? cfg[key].slice(0, max) : "");
  switch (type) {
    case "text":
      return { text: pick("text", 600) };
    case "image":
      return { url: pick("url", 500), caption: pick("caption", 120) };
    case "discord":
      return { server: pick("server", 120) };
    case "spotify":
      return { url: pick("url", 500) };
    case "roblox":
      return { username: pick("username", 80) };
    case "youtube":
      return { url: pick("url", 500) };
    case "github":
      return { username: pick("username", 80) };
    case "social":
      return { label: pick("label", 80) };
    default:
      return {};
  }
}

router.get(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      "select id, type, title, config, visible, sort_order from widgets where user_id = $1 order by sort_order, id",
      [req.user.id]
    );
    res.json({ widgets: rows, types: WIDGET_TYPES });
  })
);

router.post(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const type = oneOf(req.body.type, WIDGET_TYPES, "Widget type");
    const title = str(req.body.title, { min: 1, max: 40, field: "Widget title" });
    const { rows: max } = await q("select coalesce(max(sort_order), -1) + 1 as next from widgets where user_id = $1", [req.user.id]);
    const { rows } = await q(
      "insert into widgets (user_id, type, title, config, sort_order) values ($1,$2,$3,$4,$5) returning id, type, title, config, visible, sort_order",
      [req.user.id, type, title, JSON.stringify(sanitizeConfig(type, req.body.config)), max[0].next]
    );
    res.status(201).json({ widget: rows[0] });
  })
);

router.put(
  "/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows: owned } = await q("select type from widgets where id = $1 and user_id = $2", [id, req.user.id]);
    if (!owned.length) throw notFound("Widget not found");
    const title = str(req.body.title, { min: 1, max: 40, field: "Widget title" });
    const { rows } = await q(
      "update widgets set title = $1, config = $2 where id = $3 and user_id = $4 returning id, type, title, config, visible, sort_order",
      [title, JSON.stringify(sanitizeConfig(owned[0].type, req.body.config)), id, req.user.id]
    );
    res.json({ widget: rows[0] });
  })
);

router.post(
  "/:id/toggle",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q(
      "update widgets set visible = not visible where id = $1 and user_id = $2 returning id, visible",
      [id, req.user.id]
    );
    if (!rows.length) throw notFound("Widget not found");
    res.json({ widget: rows[0] });
  })
);

router.delete(
  "/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from widgets where id = $1 and user_id = $2 returning id", [id, req.user.id]);
    if (!rows.length) throw notFound("Widget not found");
    res.json({ ok: true });
  })
);

router.post(
  "/reorder",
  requireAuth,
  wrap(async (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(intId) : [];
    if (!ids.length) throw bad("No order provided");
    await Promise.all(ids.map((id, i) => q("update widgets set sort_order = $1 where id = $2 and user_id = $3", [i, id, req.user.id])));
    res.json({ ok: true });
  })
);

export default router;
