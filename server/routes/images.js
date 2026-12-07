import express from "express";
import fs from "node:fs";
import path from "node:path";
import { q, UPLOAD_DIR } from "../db.js";
import { requireAuth } from "../auth.js";
import { wrap, str, bad, notFound, intId } from "../util.js";
import { uploadImage, urlOf } from "../storage.js";

const router = express.Router();

function removeFile(url) {
  if (!url || !url.startsWith("/uploads/user/")) return;
  fs.promises.unlink(path.join(UPLOAD_DIR, "user", path.basename(url))).catch(() => {});
}

/* Single image upload used by avatar / banner / admin library */
router.post(
  "/single",
  requireAuth,
  uploadImage.single("file"),
  wrap(async (req, res) => {
    if (!req.file) throw bad("No image uploaded");
    res.status(201).json({ url: urlOf(req.file), mime: req.file.mimetype, size: req.file.size });
  })
);

router.get(
  "/folders",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      `select f.id, f.name, (select count(*)::int from images i where i.folder_id = f.id) as count
       from folders f where f.user_id = $1 order by f.name`,
      [req.user.id]
    );
    res.json({ folders: rows });
  })
);

router.post(
  "/folders",
  requireAuth,
  wrap(async (req, res) => {
    const name = str(req.body.name, { min: 1, max: 40, field: "Folder name" });
    const { rows } = await q("insert into folders (user_id, name) values ($1,$2) returning id, name", [req.user.id, name]);
    res.status(201).json({ folder: { ...rows[0], count: 0 } });
  })
);

router.put(
  "/folders/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const name = str(req.body.name, { min: 1, max: 40, field: "Folder name" });
    const { rows } = await q("update folders set name = $1 where id = $2 and user_id = $3 returning id, name", [name, id, req.user.id]);
    if (!rows.length) throw notFound("Folder not found");
    res.json({ folder: rows[0] });
  })
);

router.delete(
  "/folders/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from folders where id = $1 and user_id = $2 returning id", [id, req.user.id]);
    if (!rows.length) throw notFound("Folder not found");
    res.json({ ok: true });
  })
);

router.get(
  "/",
  requireAuth,
  wrap(async (req, res) => {
    const params = [req.user.id];
    let where = "where i.user_id = $1";
    const search = String(req.query.q || "").trim();
    if (search) {
      params.push(`%${search}%`);
      where += ` and i.name ilike $${params.length}`;
    }
    const folder = String(req.query.folder || "all");
    if (folder === "none") where += " and i.folder_id is null";
    else if (folder !== "all" && Number.isInteger(Number(folder))) {
      params.push(Number(folder));
      where += ` and i.folder_id = $${params.length}`;
    }
    const { rows } = await q(
      `select i.id, i.name, i.url, i.mime, i.size, i.folder_id, i.created_at, f.name as folder_name
       from images i left join folders f on f.id = i.folder_id
       ${where} order by i.created_at desc`,
      params
    );
    res.json({ images: rows });
  })
);

router.post(
  "/upload",
  requireAuth,
  uploadImage.array("files", 10),
  wrap(async (req, res) => {
    const files = req.files || [];
    if (!files.length) throw bad("No images uploaded");
    const folderId = req.body.folderId ? intId(req.body.folderId) : null;
    if (folderId) {
      const owned = await q("select 1 from folders where id = $1 and user_id = $2", [folderId, req.user.id]);
      if (!owned.rows.length) throw bad("Folder not found");
    }
    const created = [];
    for (const file of files) {
      const name = file.originalname.replace(/\.[a-z0-9]+$/i, "").slice(0, 80) || "image";
      const { rows } = await q(
        "insert into images (user_id, folder_id, name, url, mime, size) values ($1,$2,$3,$4,$5,$6) returning id, name, url, mime, size, folder_id, created_at",
        [req.user.id, folderId, name, urlOf(file), file.mimetype, file.size]
      );
      created.push(rows[0]);
    }
    res.status(201).json({ images: created });
  })
);

router.put(
  "/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const name = str(req.body.name, { min: 1, max: 80, field: "Image name" });
    let folderId = null;
    if (req.body.folderId !== undefined && req.body.folderId !== null && req.body.folderId !== "") {
      folderId = intId(req.body.folderId);
      const owned = await q("select 1 from folders where id = $1 and user_id = $2", [folderId, req.user.id]);
      if (!owned.rows.length) throw bad("Folder not found");
    }
    const { rows } = await q(
      "update images set name = $1, folder_id = $2 where id = $3 and user_id = $4 returning id, name, url, mime, size, folder_id",
      [name, folderId, id, req.user.id]
    );
    if (!rows.length) throw notFound("Image not found");
    res.json({ image: rows[0] });
  })
);

router.delete(
  "/:id",
  requireAuth,
  wrap(async (req, res) => {
    const id = intId(req.params.id);
    const { rows } = await q("delete from images where id = $1 and user_id = $2 returning url", [id, req.user.id]);
    if (!rows.length) throw notFound("Image not found");
    removeFile(rows[0].url);
    res.json({ ok: true });
  })
);

export default router;
