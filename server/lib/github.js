import fs from "node:fs";
import path from "node:path";

const API = "https://api.github.com";

export async function gh(token, endpoint, options = {}) {
  const res = await fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "cenna-profile",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(data?.message || `GitHub API error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function readme() {
  return `# CENNA PROFILE

A free personal profile platform: customizable public profiles, avatar decorations,
badges, banner library, music player, widgets, templates, image host and analytics.

## Stack

- Frontend: React 19 + TypeScript + Vite (custom glassmorphism design system)
- Backend: Node.js + Express (REST API under /api)
- Database: PostgreSQL (schema and seed created automatically on boot)
- Auth: email + password with bcrypt hashes and httpOnly session cookies
- Storage: local uploads volume served at /uploads

## Features

- Accounts, sessions, password reset
- Profile editor with live preview and publish / unpublish
- Public profiles at /u/:username
- Avatar decorations and badge collection (all free)
- Banner library with upload + crop
- Real music player with uploads, playlists and lyrics
- Widgets, social links, templates
- Image host with folders
- Analytics from real events (views, visitors, likes, clicks, plays, devices, countries)
- Admin dashboard protected on the server
- GitHub integration (token stored encrypted server-side)

## Run

\`\`\`bash
npm install
npm run dev      # frontend on :3000
npm run server   # API on :4000
\`\`\`

Set \`DATABASE_URL\`, \`JWT_SECRET\`, \`UPLOAD_DIR\` and optionally \`ADMIN_EMAIL\` /
\`ADMIN_PASSWORD\` for the first admin account.

All features are free. There is no premium tier.
`;
}

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".base44", "uploads", ".cache", "coverage"]);
const SKIP_FILES = new Set(["package-lock.json", ".env", ".env.local"]);
const MAX_FILE = 300 * 1024;

export function collectSourceFiles(root, subdirs = ["server", "src"]) {
  const files = [];
  const walk = (dir, rel) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (files.length >= 400) return;
      if (entry.name.startsWith(".") && entry.name !== ".env.example") continue;
      if (SKIP_DIRS.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, relPath);
      } else if (entry.isFile()) {
        const stat = fs.statSync(full);
        if (stat.size > MAX_FILE) continue;
        files.push({ path: relPath, content: fs.readFileSync(full, "utf8") });
      }
    }
  };
  for (const dir of subdirs) {
    const full = path.join(root, dir);
    if (fs.existsSync(full)) walk(full, dir);
  }
  for (const file of ["package.json", "index.html", "vite.config.ts", "tsconfig.json", "tsconfig.app.json", ".env.example"]) {
    const full = path.join(root, file);
    if (fs.existsSync(full) && fs.statSync(full).size <= MAX_FILE) {
      files.push({ path: file, content: fs.readFileSync(full, "utf8") });
    }
  }
  return files;
}
