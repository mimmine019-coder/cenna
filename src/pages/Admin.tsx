import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  UserRound,
  Award,
  Sparkles,
  Image as ImageIcon,
  Music,
  LayoutGrid,
  FileStack,
  Flag,
  FolderOpen,
  Bell,
  Settings,
  Github,
  Search,
  Ban,
  Check,
  Trash2,
  ShieldCheck,
  Eye,
  Heart,
  ExternalLink,
} from "lucide-react";
import { useApi } from "../lib/useApi";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";
import { Modal } from "../components/Modal";
import { nf, timeAgo } from "../lib/format";
import { Avatar } from "../components/Avatar";
import CatalogAdmin from "../components/admin/CatalogAdmin";
import ContentAdmin from "../components/admin/ContentAdmin";
import SettingsPanel from "../components/admin/SettingsPanel";
import GithubPanel from "../components/admin/GithubPanel";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "profiles", label: "Profiles", icon: UserRound },
  { id: "badges", label: "Badges", icon: Award },
  { id: "decorations", label: "Decorations", icon: Sparkles },
  { id: "banners", label: "Banners", icon: ImageIcon },
  { id: "music", label: "Music", icon: Music },
  { id: "widgets", label: "Widgets", icon: LayoutGrid },
  { id: "templates", label: "Templates", icon: FileStack },
  { id: "reports", label: "Reports", icon: Flag },
  { id: "uploads", label: "Uploads", icon: FolderOpen },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "github", label: "GitHub", icon: Github },
];

export default function Admin() {
  const [tab, setTab] = useState("overview");

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Admin Dashboard</h1>
          <div className="sub">Server-side protected. Every action below is authorised by the API.</div>
        </div>
        <span className="chip green" style={{ cursor: "default" }}><ShieldCheck size={13} /> Admin</span>
      </div>

      <div className="admin-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            <t.icon /> {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <Overview />}
      {tab === "users" && <UsersPanel />}
      {tab === "profiles" && <ProfilesPanel />}
      {["badges", "decorations", "banners"].includes(tab) && <CatalogAdmin tab={tab} />}
      {["music", "widgets", "templates", "reports", "uploads"].includes(tab) && <ContentAdmin tab={tab} />}
      {tab === "notifications" && <SettingsPanel tab="notifications" />}
      {tab === "settings" && <SettingsPanel tab="settings" />}
      {tab === "github" && <GithubPanel />}
    </div>
  );
}

function Overview() {
  const stats = useApi<any>("/admin/stats");
  const reports = useApi<any>("/admin/reports");
  const s = stats.data || {};

  const cards = [
    { label: "Users", value: s.users, icon: Users, sub: `${s.published || 0} published profiles` },
    { label: "Total views", value: s.views, icon: Eye, sub: "Across all profiles" },
    { label: "Likes", value: s.likes, icon: Heart, sub: "All time" },
    { label: "Events (7d)", value: s.events7d, icon: LayoutGrid, sub: "Views, clicks, plays" },
    { label: "Uploads", value: s.uploads, icon: FolderOpen, sub: "Images in image host" },
    { label: "Tracks", value: s.tracks, icon: Music, sub: "Uploaded music" },
    { label: "Widgets", value: s.widgets, icon: LayoutGrid, sub: "Across profiles" },
    { label: "Open reports", value: s.openReports, icon: Flag, sub: "Needs review" },
  ];

  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="stat-grid">
        {cards.map((c) => (
          <div className="stat" key={c.label}>
            <div className="stat-label">{c.label}</div>
            <div className="stat-value">{nf(c.value)}</div>
            <div className="stat-sub">{c.sub}</div>
            <div className="stat-icon"><c.icon /></div>
          </div>
        ))}
      </section>

      <div className="card">
        <div className="card-head">
          <div className="card-title"><Flag size={16} /> Latest reports</div>
          <span className="tiny muted">{reports.data?.reports?.length || 0} total</span>
        </div>
        <div className="card-body">
          {reports.data?.reports?.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Target</th><th>Reason</th><th>Reporter</th><th>Status</th><th>When</th></tr></thead>
                <tbody>
                  {reports.data.reports.slice(0, 8).map((r: any) => (
                    <tr key={r.id}>
                      <td>{r.target_label || `${r.target_type} #${r.target_id}`}</td>
                      <td className="ellipsis" style={{ maxWidth: 280 }}>{r.reason}</td>
                      <td>{r.reporter ? `@${r.reporter}` : "—"}</td>
                      <td><span className={`chip ${r.status === "open" ? "amber" : "green"}`} style={{ cursor: "default" }}>{r.status}</span></td>
                      <td className="tiny muted">{timeAgo(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="small muted">No reports submitted yet.</p>}
        </div>
      </div>
    </div>
  );
}

function UsersPanel() {
  const { push } = useToast();
  const [q, setQ] = useState("");
  const users = useApi<any>(`/admin/users?q=${encodeURIComponent(q)}`, [q]);
  const [confirm, setConfirm] = useState<any | null>(null);

  async function update(u: any, patch: any) {
    try {
      await api(`/admin/users/${u.id}`, { method: "PATCH", body: patch });
      await users.reload();
      push("success", "User updated");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function remove() {
    if (!confirm) return;
    try {
      await api(`/admin/users/${confirm.id}`, { method: "DELETE" });
      await users.reload();
      setConfirm(null);
      push("success", "User deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title"><Users size={16} /> Users</div>
        <div className="search" style={{ display: "flex", gap: 7, alignItems: "center", background: "rgba(255,255,255,0.035)", border: "1px solid var(--line-soft)", borderRadius: 99, padding: "6px 12px" }}>
          <Search size={13} className="muted" />
          <input
            style={{ border: 0, background: "transparent", outline: "none", color: "var(--text)", fontSize: 12.5, width: 180 }}
            placeholder="Search users…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>User</th><th>Email</th><th>Role</th><th>Profile</th><th>Views</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {(users.data?.users || []).map((u: any) => (
                <tr key={u.id}>
                  <td>
                    <div className="row" style={{ gap: 8 }}>
                      <Avatar src={null} name={u.display_name} size="sm" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.display_name}</div>
                        <div className="tiny muted">@{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="tiny">{u.email}</td>
                  <td>
                    <select className="select" style={{ padding: "4px 8px", fontSize: 11.5, width: 92 }} value={u.role} onChange={(e) => update(u, { role: e.target.value })}>
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td><span className={`chip ${u.published ? "green" : "plain"}`} style={{ cursor: "default" }}>{u.published ? "published" : "draft"}</span></td>
                  <td>{u.views}</td>
                  <td className="tiny muted">{timeAgo(u.created_at)}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <button className={`btn btn-sm ${u.banned ? "btn-ghost" : "btn-danger"}`} onClick={() => update(u, { banned: !u.banned })}>
                        {u.banned ? <><Check size={12} /> Unban</> : <><Ban size={12} /> Ban</>}
                      </button>
                      <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => setConfirm(u)} aria-label="Delete user"><Trash2 size={13} /></button>
                      <a className="icon-btn" style={{ width: 28, height: 28 }} href={`/u/${u.username}`} target="_blank" rel="noreferrer" aria-label="Open profile"><ExternalLink size={13} /></a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {users.data?.users?.length === 0 && <p className="small muted">No users match that search.</p>}
      </div>

      {confirm && (
        <Modal
          title="Delete user"
          onClose={() => setConfirm(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={remove}>Delete @{confirm.username}</button>
            </>
          }
        >
          <p className="small">This permanently deletes the account, profile, uploads records, music and widgets. Uploaded files on disk may remain orphaned.</p>
        </Modal>
      )}
    </div>
  );
}

function ProfilesPanel() {
  const { push } = useToast();
  const profiles = useApi<any>("/admin/profiles");

  async function toggle(p: any) {
    try {
      await api(`/admin/profiles/${p.id}/publish`, { method: "POST", body: { published: !p.published } });
      await profiles.reload();
      push("success", p.published ? "Profile unpublished" : "Profile published");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title"><UserRound size={16} /> Profiles</div>
        <span className="tiny muted">{profiles.data?.profiles?.length || 0} profiles</span>
      </div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Profile</th><th>Status</th><th>Views</th><th>Socials</th><th>Widgets</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {(profiles.data?.profiles || []).map((p: any) => (
                <tr key={p.id}>
                  <td><div style={{ fontWeight: 600 }}>{p.display_name}</div><div className="tiny muted">@{p.username}</div></td>
                  <td><span className={`chip ${p.published ? "green" : "plain"}`} style={{ cursor: "default" }}>{p.published ? "published" : "draft"}</span></td>
                  <td>{p.views}</td>
                  <td>{p.socials}</td>
                  <td>{p.widgets}</td>
                  <td className="tiny muted">{timeAgo(p.created_at)}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => toggle(p)}>{p.published ? "Unpublish" : "Publish"}</button>
                      <a className="icon-btn" style={{ width: 28, height: 28 }} href={`/u/${p.username}`} target="_blank" rel="noreferrer"><ExternalLink size={13} /></a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
