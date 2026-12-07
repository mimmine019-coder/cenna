import express from "express";
import crypto from "node:crypto";
import { q } from "../db.js";
import {
  createSession,
  destroySession,
  publicUser,
  requireAuth,
  hashPassword,
  verifyPassword,
  sessionCookieName,
} from "../auth.js";
import { wrap, str, email, username, password, bad, notFound, sha256, HttpError } from "../util.js";

const router = express.Router();

const DEFAULT_PROFILE = {
  accent: "#9D4EDD",
  cardStyle: "glass",
  border: "thin",
  glow: true,
  font: "Inter",
  animation: "fade",
  background: "aurora",
  tagline: "",
  cursor: "default",
  clickSound: false,
  enterScreen: false,
};

async function signupsAllowed() {
  const { rows } = await q("select value from site_settings where key = 'site'");
  return rows.length ? rows[0].value.allowSignups !== false : true;
}

router.post(
  "/register",
  wrap(async (req, res) => {
    if (!(await signupsAllowed())) throw bad("New signups are currently disabled");
    const mail = email(req.body.email);
    const name = username(req.body.username);
    const pass = password(req.body.password);
    const displayName = str(req.body.displayName || req.body.username, { min: 1, max: 40, field: "Display name" });

    const { rows: exists } = await q("select email, username from users where email = $1 or username = $2", [mail, name]);
    if (exists.length) {
      throw bad(exists[0].email === mail ? "An account with this email already exists" : "That username is taken");
    }
    const hash = await hashPassword(pass);
    const { rows } = await q(
      `insert into users (email, password_hash, username, display_name, profile, published)
       values ($1,$2,$3,$4,$5,false) returning *`,
      [mail, hash, name, displayName, JSON.stringify(DEFAULT_PROFILE)]
    );
    const user = rows[0];
    await q("insert into notifications (user_id, title, body) values ($1,$2,$3)", [
      user.id,
      "Welcome to CENNA PROFILE",
      "Your account is ready. Every feature is free — start with the Profile Editor and publish your page.",
    ]);
    await createSession(user.id, req, res);
    res.status(201).json({ user: publicUser(user) });
  })
);

router.post(
  "/login",
  wrap(async (req, res) => {
    const mail = email(req.body.email);
    const pass = typeof req.body.password === "string" ? req.body.password : "";
    const { rows } = await q("select * from users where email = $1", [mail]);
    if (!rows.length) throw new HttpError(401, "Email or password is incorrect");
    const user = rows[0];
    if (!(await verifyPassword(pass, user.password_hash))) throw new HttpError(401, "Email or password is incorrect");
    if (user.banned) throw new HttpError(403, "This account has been suspended");
    await createSession(user.id, req, res);
    res.json({ user: publicUser(user) });
  })
);

router.post("/logout", wrap(async (req, res) => {
  await destroySession(req, res);
  res.json({ ok: true });
}));

router.get("/me", requireAuth, wrap(async (req, res) => {
  res.json({ user: publicUser(req.user) });
}));

router.post(
  "/forgot-password",
  wrap(async (req, res) => {
    const mail = email(req.body.email);
    const { rows } = await q("select id from users where email = $1", [mail]);
    const payload = { ok: true, message: "If that email exists, a reset link has been created." };
    if (rows.length) {
      const token = crypto.randomBytes(32).toString("hex");
      await q("insert into password_resets (user_id, token_hash, expires_at) values ($1,$2, now() + interval '1 hour')", [
        rows[0].id,
        sha256(token),
      ]);
      const link = `${req.protocol}://${req.get("host")}/reset-password?token=${token}`;
      console.log(`[password-reset] ${mail}: ${link}`);
      // No mail provider is configured in this environment. Dev builds surface the
      // generated link so the flow can be completed; set ALLOW_DEV_RESET_LINKS=0 in production.
      if (process.env.ALLOW_DEV_RESET_LINKS === "1") payload.devResetUrl = link;
    }
    res.json(payload);
  })
);

router.post(
  "/reset-password",
  wrap(async (req, res) => {
    const token = str(req.body.token, { min: 10, max: 200, field: "Token" });
    const pass = password(req.body.password);
    const { rows } = await q(
      "select * from password_resets where token_hash = $1 and used = false and expires_at > now() order by id desc limit 1",
      [sha256(token)]
    );
    if (!rows.length) throw bad("This reset link is invalid or has expired");
    const hash = await hashPassword(pass);
    await q("update users set password_hash = $1 where id = $2", [hash, rows[0].user_id]);
    await q("update password_resets set used = true where id = $1", [rows[0].id]);
    await q("delete from sessions where user_id = $1", [rows[0].user_id]);
    res.json({ ok: true });
  })
);

router.patch(
  "/account",
  requireAuth,
  wrap(async (req, res) => {
    const updates = {};
    if (req.body.displayName !== undefined) updates.display_name = str(req.body.displayName, { min: 1, max: 40, field: "Display name" });
    if (req.body.bio !== undefined) updates.bio = str(req.body.bio, { max: 300, field: "Bio", optional: true });
    if (req.body.location !== undefined) updates.location = str(req.body.location, { max: 60, field: "Location", optional: true });
    if (req.body.avatarUrl !== undefined) updates.avatar_url = str(req.body.avatarUrl, { max: 500, field: "Avatar", optional: true }) || null;

    if (req.body.username !== undefined) {
      const name = username(req.body.username);
      if (name !== req.user.username) {
        const { rows } = await q("select 1 from users where username = $1 and id <> $2", [name, req.user.id]);
        if (rows.length) throw bad("That username is taken");
        updates.username = name;
      }
    }
    if (req.body.email !== undefined) {
      const mail = email(req.body.email);
      if (mail !== req.user.email) {
        const { rows } = await q("select 1 from users where email = $1 and id <> $2", [mail, req.user.id]);
        if (rows.length) throw bad("An account with this email already exists");
        updates.email = mail;
        updates.email_verified = false;
      }
    }
    if (req.body.newPassword !== undefined && req.body.newPassword !== "") {
      const pass = password(req.body.newPassword);
      if (!(await verifyPassword(req.body.currentPassword || "", req.user.password_hash))) {
        throw bad("Current password is incorrect");
      }
      updates.password_hash = await hashPassword(pass);
    }

    const keys = Object.keys(updates);
    if (!keys.length) return res.json({ user: publicUser(req.user) });
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
    const { rows } = await q(`update users set ${sets} where id = $${keys.length + 1} returning *`, [
      ...keys.map((k) => updates[k]),
      req.user.id,
    ]);
    if (updates.password_hash) {
      await q("delete from sessions where user_id = $1 and id <> $2", [req.user.id, req.sessionId]);
    }
    res.json({ user: publicUser(rows[0]) });
  })
);

router.get(
  "/sessions",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q(
      "select id, user_agent, ip, created_at, expires_at from sessions where user_id = $1 and expires_at > now() order by created_at desc",
      [req.user.id]
    );
    res.json({
      sessions: rows.map((r) => ({
        id: r.id,
        current: r.id === req.sessionId,
        userAgent: r.user_agent,
        ip: r.ip,
        createdAt: r.created_at,
        expiresAt: r.expires_at,
      })),
    });
  })
);

router.delete(
  "/sessions/:id",
  requireAuth,
  wrap(async (req, res) => {
    const { rows } = await q("delete from sessions where id = $1 and user_id = $2 returning id", [req.params.id, req.user.id]);
    if (!rows.length) throw notFound("Session not found");
    if (rows[0].id === req.sessionId) {
      res.clearCookie(sessionCookieName, { path: "/" });
    }
    res.json({ ok: true });
  })
);

export default router;
