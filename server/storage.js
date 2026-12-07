import multer from "multer";
import crypto from "node:crypto";
import path from "node:path";
import { UPLOAD_DIR } from "./db.js";
import { bad } from "./util.js";

const IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const AUDIO_MIME = new Set(["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4", "audio/aac", "audio/webm"]);

const EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "audio/mpeg": ".mp3",
  "audio/mp3": ".mp3",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
  "audio/aac": ".aac",
  "audio/webm": ".webm",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(UPLOAD_DIR, "user");
    import("node:fs").then((fs) => {
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    });
  },
  filename: (_req, file, cb) => {
    const ext = EXT[file.mimetype] || path.extname(file.originalname).toLowerCase().slice(0, 8) || ".bin";
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
  },
});

function filter(kinds) {
  return (_req, file, cb) => {
    const ok = kinds === "image" ? IMAGE_MIME.has(file.mimetype) : AUDIO_MIME.has(file.mimetype);
    if (!ok) return cb(bad(kinds === "image" ? "Only JPG, PNG, WEBP or GIF images are allowed" : "Only MP3, WAV, OGG, M4A or WEBM audio is allowed"));
    cb(null, true);
  };
}

export const uploadImage = multer({ storage, limits: { fileSize: 12 * 1024 * 1024 }, fileFilter: filter("image") });
export const uploadAudio = multer({ storage, limits: { fileSize: 30 * 1024 * 1024 }, fileFilter: filter("audio") });

export const urlOf = (file) => (file ? `/uploads/user/${file.filename}` : null);
