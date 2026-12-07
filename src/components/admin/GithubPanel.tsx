import { useEffect, useState } from "react";
import { Github, Link2, RefreshCw, FileText, Unplug, CheckCircle2, AlertTriangle, KeyRound } from "lucide-react";
import { useApi } from "../../lib/useApi";
import { api } from "../../lib/api";
import { useToast } from "../../components/Toast";
import { timeAgo } from "../../lib/format";

export default function GithubPanel() {
  const { push } = useToast();
  const status = useApi<any>("/admin/github/status");
  const [token, setToken] = useState("");
  const [repo, setRepo] = useState("");
  const [create, setCreate] = useState(true);
  const [repos, setRepos] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const s = status.data;

  useEffect(() => {
    if (s?.connected && !repos.length) {
      api<any>("/admin/github/repos")
        .then((d) => setRepos(d.repos || []))
        .catch(() => setRepos([]));
    }
  }, [s?.connected]);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setBusy("connect");
    setError("");
    try {
      await api("/admin/github/connect", { method: "POST", body: { token, repo: repo || undefined, create } });
      setToken("");
      setRepos([]);
      await status.reload();
      push("success", "GitHub connected");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  async function chooseRepo(fullName: string) {
    setBusy("repo");
    try {
      await api("/admin/github/repo", { method: "POST", body: { repo: fullName } });
      await status.reload();
      push("success", `Repository set to ${fullName}`);
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(null);
    }
  }

  async function sync() {
    setBusy("sync");
    try {
      const res = await api<any>("/admin/github/sync", { method: "POST" });
      await status.reload();
      push("success", `Synced ${res.files} files to ${res.branch}`);
    } catch (err: any) {
      await status.reload();
      push("error", err.message);
    } finally {
      setBusy(null);
    }
  }

  async function readme() {
    setBusy("readme");
    try {
      await api("/admin/github/readme", { method: "POST" });
      push("success", "README.md written to the repository");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(null);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect GitHub and delete the stored token?")) return;
    setBusy("disconnect");
    try {
      await api("/admin/github/disconnect", { method: "DELETE" });
      await status.reload();
      setRepos([]);
      push("success", "GitHub disconnected");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="card">
        <div className="card-head">
          <div className="card-title"><Github size={16} /> GitHub integration</div>
          {s?.connected ? (
            <span className="chip green" style={{ cursor: "default" }}><CheckCircle2 size={12} /> Connected</span>
          ) : (
            <span className="chip amber" style={{ cursor: "default" }}><AlertTriangle size={12} /> Not connected</span>
          )}
        </div>
        <div className="card-body stack">
          {s?.connected ? (
            <>
              <div className="row between">
                <div>
                  <div className="small muted">Repository</div>
                  <div style={{ fontWeight: 600 }}>{s.repo ? `${s.owner}/${s.repo}` : "No repository selected"}</div>
                </div>
                {s.repo && (
                  <a className="btn btn-ghost btn-sm" href={`https://github.com/${s.owner}/${s.repo}`} target="_blank" rel="noreferrer">
                    Open on GitHub <Link2 size={13} />
                  </a>
                )}
              </div>
              <div className="row between small">
                <span className="muted">Last sync</span>
                <span>{s.lastSync ? timeAgo(s.lastSync) : "never"}</span>
              </div>
              <div className="row between small">
                <span className="muted">Status</span>
                <span className={`chip ${s.status === "error" ? "red" : "green"}`} style={{ cursor: "default" }}>{s.status}</span>
              </div>
              {s.lastError && <div className="error-text">{s.lastError}</div>}

              <div className="row" style={{ gap: 8 }}>
                <button className="btn btn-primary" onClick={sync} disabled={busy !== null || !s.repo}>
                  {busy === "sync" ? <span className="spinner" /> : <RefreshCw size={15} />} Sync source now
                </button>
                <button className="btn btn-ghost" onClick={readme} disabled={busy !== null || !s.repo}>
                  {busy === "readme" ? <span className="spinner" /> : <FileText size={15} />} Write README.md
                </button>
                <button className="btn btn-danger" onClick={disconnect} disabled={busy !== null}>
                  <Unplug size={15} /> Disconnect
                </button>
              </div>

              <div className="field" style={{ marginTop: 6 }}>
                <label className="label">Choose another repository</label>
                <div className="row">
                  <select
                    className="select"
                    style={{ flex: 1 }}
                    defaultValue=""
                    onChange={(e) => e.target.value && chooseRepo(e.target.value)}
                  >
                    <option value="">Select a repository…</option>
                    {repos.map((r) => (
                      <option key={r.fullName} value={r.fullName}>{r.fullName}{r.private ? " (private)" : ""}</option>
                    ))}
                  </select>
                  {busy === "repo" && <span className="spinner" />}
                </div>
                <span className="hint">Repositories are listed with the stored token; the token never reaches the browser.</span>
              </div>
            </>
          ) : (
            <form className="stack" onSubmit={connect}>
              <div className="field">
                <label className="label"><KeyRound size={12} /> Personal access token</label>
                <input className="input" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ghp_…" required />
                <span className="hint">
                  Create a fine-grained token with “Contents: read and write” on the target repository. It is encrypted
                  server-side and never returned to the browser.
                </span>
              </div>
              <div className="field">
                <label className="label">Repository (owner/name)</label>
                <input className="input" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="yourname/cenna-profile" />
              </div>
              <label className="row small" style={{ gap: 7 }}>
                <input type="checkbox" checked={create} onChange={(e) => setCreate(e.target.checked)} />
                Create the repository if it does not exist (private)
              </label>
              {error && <div className="error-text">{error}</div>}
              <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy === "connect"}>
                {busy === "connect" ? <span className="spinner" /> : <Github size={15} />} Connect GitHub
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><div className="card-title"><RefreshCw size={16} /> Sync log</div></div>
        <div className="card-body">
          {s?.logs?.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Action</th><th>Status</th><th>Detail</th><th>When</th></tr></thead>
                <tbody>
                  {s.logs.map((l: any, i: number) => (
                    <tr key={i}>
                      <td>{l.action}</td>
                      <td><span className={`chip ${l.status === "ok" ? "green" : "red"}`} style={{ cursor: "default" }}>{l.status}</span></td>
                      <td className="tiny muted ellipsis" style={{ maxWidth: 380 }}>{l.detail}</td>
                      <td className="tiny muted">{timeAgo(l.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="small muted">No sync attempts yet.</p>}
        </div>
      </div>
    </div>
  );
}
