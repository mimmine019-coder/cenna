import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { q } from "./db.js";
import { unauthorized, forbidden } from "./util.js";

const COOKIE = "cenna_session";
const DAYS = 30;
const secret = () => process.env.JWT_SECRET || "cenna-dev-secret";

export async function createSession(userId, req, res) {
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + DAYS * 86400000);
  await q("insert into sessions (id, user_id, user_agent, ip, expires_at) values ($1,$2,$3,$4,$5)", [
    id,
    userId,
    String(req.headers["user-agent"] || "").slice(0, 300),
    String(req.ip || "").slice(0, 60),
    expiresAt,
  ]);
  const token = jwt.sign({ uid: userId, sid: id }, secret(), { expiresIn: `${DAYS}d` });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.BASE44_PREVIEW_MODE !== "1",
    maxAge: DAYS * 86400000,
    path: "/",
  });
  return id;
}

export async function destroySession(req, res) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, secret());
      await q("delete from sessions where id = $1", [payload.sid]);
    } catch {
      /* expired token, nothing to revoke */
    }
  }
  res.clearCookie(COOKIE, { path: "/" });
}

export const sessionCookieName = COOKIE;

export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    location: row.location,
    role: row.role,
    banned: row.banned,
    emailVerified: row.email_verified,
    published: row.published,
    profile: row.profile || {},
    decorationSlug: row.decoration_slug,
    bannerUrl: row.banner_url,
    views: row.views,
    createdAt: row.created_at,
  };
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE];
    if (!token) throw unauthorized();
    let payload;
    try {
      payload = jwt.verify(token, secret());
    } catch {
      throw unauthorized("Session expired, please sign in again");
    }
    const { rows } = await q(
      `select u.*, s.id as session_id, s.expires_at from sessions s
       join users u on u.id = s.user_id
       where s.id = $1 and s.expires_at > now()`,
      [payload.sid]
    );
    if (!rows.length) throw unauthorized("Session expired, please sign in again");
    const user = rows[0];
    if (user.banned) throw forbidden("This account has been suspended");
    req.user = user;
    req.sessionId = user.session_id;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role !== "admin") return next(forbidden("Admin access required"));
    next();
  });
}

export function optionalAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return next();
  jwt.verify(token, secret(), async (err, payload) => {
    if (err) return next();
    try {
      const { rows } = await q(
        `select u.* from sessions s join users u on u.id = s.user_id where s.id = $1 and s.expires_at > now()`,
        [payload.sid]
      );
      if (rows.length && !rows[0].banned) req.user = rows[0];
    } catch {
      /* ignore */
    }
    next();
  });
}

export async function verifyPassword(plain, hash) {
  const bcrypt = (await import("bcryptjs")).default;
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain) {
  const bcrypt = (await import("bcryptjs")).default;
  return bcrypt.hash(plain, 10);
}
