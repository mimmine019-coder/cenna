import express from "express";
import fs from "node:fs";
import path from "node:path";
import { q, UPLOAD_DIR } from "../db.js";
import { requireAuth } from "../auth.js";
import { wrap, str, bad, notFound, intId } from "../util.js";
import { uploadAudio, urlOf } from "../storage.js";

const router = express.Router();

function removeFile(url) {
  if (!url || !url.startsWith("/uploads/user/")) return;
  const file = path.join(UPLOAD_DIR, "user", path.basename(url));
  fs.promises.unlink(file).catch(() => {});
}

router.get(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      "select id, title, artist, audio_url, cover_url, lyrics, plays, sort_order from tracks where user_id = $1 order by sort_order, id",
      [req.user.id]
    );
    res.json({ tracks: rows });
  })
);

router.post(
  "/",
  requireAuth,
  uploadAudio.fields([{ name: "audio", maxCount: 1 }, { name: "cover", maxCount: 1 }]),
  wrap(async (req, res) => {
    const audio = req.files?.audio?.[0];
    const cover = req.files?.cover?.[0];
    if (!audio) throw bad("An audio file is required");
    const title = str(req.body.title, { min: 1, max: 80, field: "Song title" });
    const artist = str(req.body.artist, { max: 80, field: "Artist", optional: true });
    const lyrics = str(req.body.lyrics, { max: 4000, field: "Lyrics", optional: true });
    const { rows: max } = await q("select coalesce(max(sort_order), -1) + 1 as next from tracks where user_id = $1", [req.user.id]);
    const { rows } = await q(
      `insert into tracks (user_id, title, artist, audio_url, cover_url, lyrics, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7) returning id, title, artist, audio_url, cover_url, lyrics, plays, sort_order`,
      [req.user.id, title, artist, urlOf(audio), urlOf(cover), lyrics, max[0].next]
    );
    res.status(201).json({ track: rows[0] });
  })
);

router.put(
  "/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const title = str(req.body.title, { min: 1, max: 80, field: "Song title" });
    const artist = str(req.body.artist, { max: 80, field: "Artist", optional: true });
    const lyrics = str(req.body.lyrics, { max: 4000, field: "Lyrics", optional: true });
    const { rows } = await q(
      "update tracks set title = $1, artist = $2, lyrics = $3 where id = $4 and user_id = $5 returning id, title, artist, audio_url, cover_url, lyrics, plays, sort_order",
      [title, artist, lyrics, id, req.user.id]
    );
    if (!rows.length) throw notFound("Track not found");
    res.json({ track: rows[0] });
  })
);

router.delete(
  "/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from tracks where id = $1 and user_id = $2 returning audio_url, cover_url", [id, req.user.id]);
    if (!rows.length) throw notFound("Track not found");
    removeFile(rows[0].audio_url);
    removeFile(rows[0].cover_url);
    res.json({ ok: true });
  })
);

router.post(
  "/reorder",
  requireAuth,
  wrap(async (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(intId) : [];
    if (!ids.length) throw bad("No order provided");
    await Promise.all(ids.map((id, i) => q("update tracks set sort_order = $1 where id = $2 and user_id = $3", [i, id, req.user.id])));
    res.json({ ok: true });
  })
);

export default router;
