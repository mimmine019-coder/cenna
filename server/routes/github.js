import express from "express";
import path from "node:path";
import { q } from "../db.js";
import { requireAdmin } from "../auth.js";
import { wrap, str, bad, notFound, encrypt, decrypt } from "../util.js";
import { gh, readme, collectSourceFiles } from "../lib/github.js";

const router = express.Router();
router.use(requireAdmin);

async function connection() {
  const { rows } = await q("select * from github_connections where id = 1");
  return rows[0];
}

async function log(action, status, detail) {
  await q("insert into sync_log (action, status, detail) values ($1,$2,$3)", [action, status, String(detail || "").slice(0, 500)]);
}

async function tokenOf(conn) {
  if (!conn?.token_enc) throw bad("GitHub is not connected yet");
  try {
    return decrypt(conn.token_enc);
  } catch {
    throw bad("Stored GitHub token cannot be read. Please reconnect.");
  }
}

router.get(
  "/status",
  wrap(async (_req, res) => {
    const conn = await connection();
    const logs = await q("select action, status, detail, created_at from sync_log order by id desc limit 8");
    res.json({
      connected: !!conn?.token_enc,
      status: conn?.status || "disconnected",
      owner: conn?.owner || null,
      repo: conn?.repo || null,
      lastSync: conn?.last_sync || null,
      lastError: conn?.last_error || null,
      logs: logs.rows,
    });
  })
);

router.post(
  "/connect",
  wrap(async (req, res) => {
    const token = str(req.body.token, { min: 10, max: 200, field: "Token" });
    let me;
    try {
      me = await gh(token, "/user");
    } catch (err) {
      throw bad(`GitHub rejected this token: ${err.message}`);
    }
    const repoInput = req.body.repo ? str(req.body.repo, { max: 140, field: "Repository" }) : "";
    let owner = me.login;
    let repo = null;
    let status = "connected";

    if (repoInput) {
      const clean = repoInput.replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/^\/+/, "");
      const parts = clean.split("/");
      if (parts.length !== 2) throw bad("Repository must look like owner/name");
      owner = parts[0];
      repo = parts[1];
      try {
        await gh(token, `/repos/${owner}/${repo}`);
      } catch (err) {
        if (err.status === 404 && req.body.create === true) {
          const created = await gh(token, "/user/repos", {
            method: "POST",
            body: JSON.stringify({ name: repo, private: true, description: "CENNA PROFILE source" }),
          });
          owner = created.owner.login;
          repo = created.name;
        } else if (err.status === 404) {
          throw bad("Repository not found. Enable \"create repository\" to create it.");
        } else {
          throw bad(`Cannot access repository: ${err.message}`);
        }
      }
    }

    await q(
      `update github_connections set token_enc = $1, owner = $2, repo = $3, status = $4, last_error = null, updated_at = now() where id = 1`,
      [encrypt(token), owner, repo, status]
    );
    await log("connect", "ok", repo ? `${owner}/${repo}` : `token validated for ${owner}`);
    res.json({ connected: true, owner, repo, status });
  })
);

router.get(
  "/repos",
  wrap(async (_req, res) => {
    const conn = await connection();
    const token = await tokenOf(conn);
    const repos = await gh(token, "/user/repos?per_page=100&sort=updated");
    res.json({
      repos: repos.map((r) => ({
        fullName: r.full_name,
        name: r.name,
        owner: r.owner.login,
        private: r.private,
        defaultBranch: r.default_branch,
        updatedAt: r.updated_at,
      })),
    });
  })
);

router.post(
  "/repo",
  wrap(async (req, res) => {
    const conn = await connection();
    const token = await tokenOf(conn);
    const repoInput = str(req.body.repo, { min: 3, max: 140, field: "Repository" });
    const clean = repoInput.replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/^\/+/, "");
    const parts = clean.split("/");
    if (parts.length !== 2) throw bad("Repository must look like owner/name");
    const [owner, repo] = parts;
    try {
      await gh(token, `/repos/${owner}/${repo}`);
    } catch (err) {
      if (err.status === 404 && req.body.create === true) {
        await gh(token, "/user/repos", { method: "POST", body: JSON.stringify({ name: repo, private: true }) });
      } else {
        throw bad(err.status === 404 ? "Repository not found" : err.message);
      }
    }
    await q("update github_connections set owner = $1, repo = $2, status = 'connected', last_error = null where id = 1", [owner, repo]);
    res.json({ owner, repo });
  })
);

async function ensureBranch(token, owner, repo) {
  const info = await gh(token, `/repos/${owner}/${repo}`);
  const branch = info.default_branch || "main";
  try {
    const ref = await gh(token, `/repos/${owner}/${repo}/git/ref/heads/${branch}`);
    return { branch, headSha: ref.object.sha };
  } catch (err) {
    if (err.status !== 404) throw err;
    // Empty repository: seed it with the README so a first commit exists.
    await gh(token, `/repos/${owner}/${repo}/contents/README.md`, {
      method: "PUT",
      body: JSON.stringify({ message: "chore: initialize CENNA PROFILE", content: Buffer.from(readme()).toString("base64") }),
    });
    const ref = await gh(token, `/repos/${owner}/${repo}/git/ref/heads/${branch}`);
    return { branch, headSha: ref.object.sha };
  }
}

router.post(
  "/sync",
  wrap(async (_req, res) => {
    const conn = await connection();
    if (!conn?.repo) throw bad("Choose a repository before syncing");
    const token = await tokenOf(conn);
    const root = process.env.BASE44_PROJECT_ROOT || process.cwd();
    try {
      const { branch, headSha } = await ensureBranch(token, conn.owner, conn.repo);
      const files = collectSourceFiles(root);
      if (!files.length) throw new Error("No source files found to sync");
      const blobs = [];
      for (const file of files) {
        const blob = await gh(token, `/repos/${conn.owner}/${conn.repo}/git/blobs`, {
          method: "POST",
          body: JSON.stringify({ content: Buffer.from(file.content).toString("base64"), encoding: "base64" }),
        });
        blobs.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
      }
      const tree = await gh(token, `/repos/${conn.owner}/${conn.repo}/git/trees`, {
        method: "POST",
        body: JSON.stringify({ tree: blobs }),
      });
      const commit = await gh(token, `/repos/${conn.owner}/${conn.repo}/git/commits`, {
        method: "POST",
        body: JSON.stringify({
          message: `chore: sync CENNA PROFILE source (${files.length} files)`,
          tree: tree.sha,
          parents: [headSha],
        }),
      });
      await gh(token, `/repos/${conn.owner}/${conn.repo}/git/refs/heads/${branch}`, {
        method: "PATCH",
        body: JSON.stringify({ sha: commit.sha, force: false }),
      });
      await q(
        "update github_connections set status = 'synced', last_sync = now(), last_error = null where id = 1"
      );
      await log("sync", "ok", `${files.length} files → ${conn.owner}/${conn.repo}@${branch} ${commit.sha.slice(0, 7)}`);
      res.json({ ok: true, files: files.length, commit: commit.sha, branch, url: `https://github.com/${conn.owner}/${conn.repo}` });
    } catch (err) {
      await q("update github_connections set status = 'error', last_error = $1 where id = 1", [String(err.message).slice(0, 400)]);
      await log("sync", "error", err.message);
      throw bad(`Sync failed: ${err.message}`);
    }
  })
);

router.post(
  "/readme",
  wrap(async (_req, res) => {
    const conn = await connection();
    if (!conn?.repo) throw bad("Choose a repository first");
    const token = await tokenOf(conn);
    const content = Buffer.from(readme()).toString("base64");
    let sha;
    try {
      const existing = await gh(token, `/repos/${conn.owner}/${conn.repo}/contents/README.md`);
      sha = existing.sha;
    } catch {
      sha = undefined;
    }
    await gh(token, `/repos/${conn.owner}/${conn.repo}/contents/README.md`, {
      method: "PUT",
      body: JSON.stringify({ message: "docs: update README", content, ...(sha ? { sha } : {}) }),
    });
    await log("readme", "ok", `${conn.owner}/${conn.repo}`);
    res.json({ ok: true, url: `https://github.com/${conn.owner}/${conn.repo}/blob/HEAD/README.md` });
  })
);

router.delete(
  "/disconnect",
  wrap(async (_req, res) => {
    await q(
      "update github_connections set token_enc = null, owner = null, repo = null, status = 'disconnected', last_error = null where id = 1"
    );
    await log("disconnect", "ok", "token removed");
    res.json({ ok: true });
  })
);

export default router;
