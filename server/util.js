import crypto from "node:crypto";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const bad = (msg) => new HttpError(400, msg);
export const unauthorized = (msg = "Not signed in") => new HttpError(401, msg);
export const forbidden = (msg = "Not allowed") => new HttpError(403, msg);
export const notFound = (msg = "Not found") => new HttpError(404, msg);

export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function str(value, { min = 0, max = 500, field = "value", optional = false } = {}) {
  if (value === undefined || value === null || value === "") {
    if (optional || min === 0) return "";
    throw bad(`${field} is required`);
  }
  if (typeof value !== "string") throw bad(`${field} must be text`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw bad(`${field} must be at least ${min} characters`);
  if (trimmed.length > max) throw bad(`${field} must be at most ${max} characters`);
  return trimmed;
}

export function email(value) {
  const v = str(value, { min: 3, max: 190, field: "Email" }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) throw bad("Enter a valid email address");
  return v;
}

export function username(value) {
  const v = str(value, { min: 3, max: 20, field: "Username" }).toLowerCase();
  if (!/^[a-z0-9_]+$/.test(v)) throw bad("Username may only contain letters, numbers and _");
  if (/^\d+$/.test(v)) throw bad("Username cannot be only numbers");
  return v;
}

export function password(value) {
  if (typeof value !== "string" || value.length < 8) throw bad("Password must be at least 8 characters");
  if (value.length > 200) throw bad("Password is too long");
  return value;
}

export function intId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw bad("Invalid id");
  return n;
}

export const oneOf = (value, allowed, field = "value") => {
  if (!allowed.includes(value)) throw bad(`${field} is invalid`);
  return value;
};

export const sha256 = (v) => crypto.createHash("sha256").update(v).digest("hex");

export function visitorHash(req) {
  const day = new Date().toISOString().slice(0, 10);
  const raw = `${req.ip}|${req.headers["user-agent"] || ""}|${day}|${process.env.JWT_SECRET || "dev"}`;
  return sha256(raw).slice(0, 32);
}

export function deviceOf(ua = "") {
  const s = ua.toLowerCase();
  if (/ipad|tablet|kindle|playbook|silk/.test(s)) return "tablet";
  if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(s)) return "mobile";
  return "desktop";
}

export function countryOf(req) {
  const c = req.headers["cf-ipcountry"] || req.headers["x-country-code"] || req.headers["x-vercel-ip-country"];
  return typeof c === "string" && /^[A-Za-z]{2}$/.test(c) ? c.toUpperCase() : null;
}

const SECRET = () => process.env.JWT_SECRET || "cenna-dev-secret";
const key = () => crypto.scryptSync(SECRET(), "cenna-github", 32);

export function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}.${cipher.getAuthTag().toString("base64")}.${enc.toString("base64")}`;
}

export function decrypt(payload) {
  const [ivB64, tagB64, dataB64] = String(payload).split(".");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Malformed encrypted value");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
}

export const slugify = (v) =>
  String(v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
