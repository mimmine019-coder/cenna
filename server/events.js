import { q } from "./db.js";
import { visitorHash, deviceOf, countryOf } from "./util.js";

export const EVENT_TYPES = ["view", "like", "link_click", "widget_click", "music_play"];

export async function recordEvent(userId, req, type, ref = null) {
  if (!EVENT_TYPES.includes(type)) return;
  await q(
    "insert into events (user_id, type, ref, device, country, visitor) values ($1,$2,$3,$4,$5,$6)",
    [userId, type, ref ? String(ref).slice(0, 120) : null, deviceOf(req.headers["user-agent"] || ""), countryOf(req), visitorHash(req)]
  );
}
