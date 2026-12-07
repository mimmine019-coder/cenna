import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { initDb, q, UPLOAD_DIR } from "./db.js";
import { HttpError } from "./util.js";
import { requireAuth } from "./auth.js";
import { wrap, str, oneOf, intId } from "./util.js";
import authRoutes from "./routes/auth.js";
import profileRoutes from "./routes/profile.js";
import catalogRoutes from "./routes/catalog.js";
import musicRoutes from "./routes/music.js";
import widgetRoutes from "./routes/widgets.js";
import imageRoutes from "./routes/images.js";
import analyticsRoutes from "./routes/analytics.js";
import adminRoutes from "./routes/admin.js";
import githubRoutes from "./routes/github.js";

const app = express();
app.set("trust proxy", true);
app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    maxAge: "1h",
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

app.get("/api/health", wrap(async (_req, res) => {
  await q("select 1");
  res.json({ ok: true });
}));

/* Simple in-memory rate limit for credential endpoints */
const buckets = new Map();
function authLimiter(req, res, next) {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.start > 60000) {
    buckets.set(key, { start: now, count: 1 });
    return next();
  }
  bucket.count += 1;
  if (bucket.count > 25) {
    return res.status(429).json({ error: "Too many attempts. Please wait a minute." });
  }
  next();
}

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api", catalogRoutes);
app.use("/api/music", musicRoutes);
app.use("/api/widgets", widgetRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/admin/github", githubRoutes);
app.use("/api/admin", adminRoutes);

/* Public site info + platform stats (real counts) */
app.get(
  "/api/site",
  wrap(async (_req, res) => {
    const settings = await q("select value from site_settings where key = 'site'");
    const counts = await q(
      `select (select count(*)::int from users) as users,
              (select count(*)::int from users where published = true) as profiles,
              (select count(*)::int from events) as events,
              (select count(*)::int from decorations) as decorations,
              (select count(*)::int from badges) as badges,
              (select count(*)::int from banners) as banners`
    );
    res.json({ settings: settings.rows[0]?.value || {}, counts: counts.rows[0] });
  })
);

/* Notifications for the signed-in user (own + broadcasts) */
app.get(
  "/api/notifications",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      `select id, title, body, read, created_at from notifications
       where user_id = $1 or user_id is null order by created_at desc limit 50`,
      [req.user.id]
    );
    res.json({ notifications: rows });
  })
);

app.post(
  "/api/notifications/read",
  requireAuth,
  wrap(async (req, res) => {
    await q("update notifications set read = true where user_id = $1 and read = false", [req.user.id]);
    res.json({ ok: true });
  })
);

/* Report a profile */
app.post(
  "/api/reports",
  requireAuth,
  wrap(async (req, res) => {
    const targetType = oneOf(req.body.targetType || "profile", ["profile", "image", "template"], "Target");
    const targetId = intId(req.body.targetId);
    const reason = str(req.body.reason, { min: 5, max: 500, field: "Reason" });
    let label = "";
    if (targetType === "profile") {
      const { rows } = await q("select username from users where id = $1", [targetId]);
      if (!rows.length) throw new HttpError(404, "Profile not found");
      label = `@${rows[0].username}`;
    }
    await q(
      "insert into reports (reporter_id, target_type, target_id, target_label, reason) values ($1,$2,$3,$4,$5)",
      [req.user.id, targetType, targetId, label, reason]
    );
    res.status(201).json({ ok: true });
  })
);

app.use("/api", (_req, res) => res.status(404).json({ error: "Endpoint not found" }));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "File is too large" : err.message;
    return res.status(400).json({ error: msg });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error("[api]", err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

const PORT = Number(process.env.PORT || 4000);

initDb()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => console.log(`CENNA PROFILE API listening on :${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to start API", err);
    process.exit(1);
  });
