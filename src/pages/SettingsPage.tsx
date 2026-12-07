import { useEffect, useRef, useState } from "react";
import { Save, KeyRound, Monitor, Trash2, Bell, UploadCloud, Send, UserRound, ShieldCheck } from "lucide-react";
import { Avatar } from "../components/Avatar";
import { useApi } from "../lib/useApi";
import { useAuth } from "../lib/auth";
import { api, postForm } from "../lib/api";
import { useToast } from "../components/Toast";
import { timeAgo } from "../lib/format";

export default function SettingsPage() {
  const { user, refresh } = useAuth();
  const { push } = useToast();
  const sessions = useApi<any>("/auth/sessions");
  const notifications = useApi<any>("/notifications");
  const [form, setForm] = useState({ displayName: "", username: "", email: "", bio: "", location: "", avatarUrl: "" });
  const [pass, setPass] = useState({ currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setForm({
        displayName: user.displayName,
        username: user.username,
        email: user.email,
        bio: user.bio || "",
        location: user.location || "",
        avatarUrl: user.avatarUrl || "",
      });
    }
  }, [user?.id]);

  async function saveAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/auth/account", { method: "PATCH", body: form });
      await refresh();
      push("success", "Account updated");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/auth/account", { method: "PATCH", body: pass });
      setPass({ currentPassword: "", newPassword: "" });
      await sessions.reload();
      push("success", "Password changed — other sessions were signed out");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    try {
      await api(`/auth/sessions/${id}`, { method: "DELETE" });
      await sessions.reload();
      push("success", "Session revoked");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function uploadAvatar(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const data = await postForm<{ url: string }>("/images/single", fd);
      setForm((f) => ({ ...f, avatarUrl: data.url }));
      push("success", "Avatar uploaded — press Save to apply");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function togglePublish() {
    if (!user) return;
    try {
      await api("/profile/publish", { method: "POST", body: { published: !user.published } });
      await refresh();
      push("success", user.published ? "Profile unpublished" : "Profile published");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  if (!user) return null;

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <div className="sub">Account details, security, sessions and notifications.</div>
        </div>
        <span className={`chip ${user.published ? "green" : "amber"}`} style={{ cursor: "default" }}>
          {user.published ? "Profile published" : "Profile is a draft"}
        </span>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.2fr) minmax(0,0.8fr)" }}>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div className="card-title"><UserRound size={16} /> Account</div></div>
            <div className="card-body">
              <form className="stack" onSubmit={saveAccount}>
                <div className="row" style={{ gap: 14 }}>
                  <Avatar src={form.avatarUrl || null} name={form.displayName || user.displayName} size="lg" />
                  <div className="stack" style={{ gap: 6 }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
                      <UploadCloud size={14} /> Upload avatar
                    </button>
                    <span className="hint">Stored on the app's uploads volume</span>
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
                  </div>
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label className="label">Display name</label>
                    <input className="input" value={form.displayName} maxLength={40} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">Username</label>
                    <input className="input" value={form.username} maxLength={20} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} />
                  </div>
                  <div className="field">
                    <label className="label">Email</label>
                    <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    <span className="hint">{user.emailVerified ? "Verified" : "Not verified — changing email resets verification"}</span>
                  </div>
                  <div className="field">
                    <label className="label">Location</label>
                    <input className="input" value={form.location} maxLength={60} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="field full">
                    <label className="label">Bio</label>
                    <textarea className="textarea" maxLength={300} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
                  </div>
                </div>
                <div className="row">
                  <button className="btn btn-primary" disabled={busy}><Save size={15} /> Save account</button>
                  <button type="button" className="btn btn-ghost" onClick={togglePublish}>
                    <Send size={15} /> {user.published ? "Unpublish profile" : "Publish profile"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title"><KeyRound size={16} /> Password</div></div>
            <div className="card-body">
              <form className="stack" onSubmit={changePassword}>
                <div className="form-grid">
                  <div className="field">
                    <label className="label">Current password</label>
                    <input className="input" type="password" required value={pass.currentPassword} onChange={(e) => setPass({ ...pass, currentPassword: e.target.value })} />
                  </div>
                  <div className="field">
                    <label className="label">New password</label>
                    <input className="input" type="password" required minLength={8} value={pass.newPassword} onChange={(e) => setPass({ ...pass, newPassword: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}>Update password</button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title"><Monitor size={16} /> Active sessions</div>
              <span className="tiny muted">{sessions.data?.sessions?.length || 0} active</span>
            </div>
            <div className="card-body">
              {sessions.loading ? <div className="skeleton" style={{ height: 80 }} /> : (
                <div className="stack" style={{ gap: 8 }}>
                  {(sessions.data?.sessions || []).map((s: any) => (
                    <div key={s.id} className="row between" style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid var(--line-soft)" }}>
                      <div style={{ minWidth: 0 }}>
                        <div className="small row" style={{ gap: 6 }}>
                          {s.current && <ShieldCheck size={13} style={{ color: "#34d399" }} />}
                          <span className="ellipsis" style={{ maxWidth: 340 }}>{s.userAgent || "Unknown device"}</span>
                        </div>
                        <div className="tiny muted">Started {timeAgo(s.createdAt)} · {s.ip || "unknown IP"}</div>
                      </div>
                      {!s.current && (
                        <button className="btn btn-danger btn-sm" onClick={() => revoke(s.id)}><Trash2 size={13} /> Revoke</button>
                      )}
                      {s.current && <span className="chip green" style={{ cursor: "default" }}>This device</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div className="card-title"><Bell size={16} /> Notifications</div>
              <button className="tiny" style={{ color: "#c084fc", background: "none", border: 0, cursor: "pointer" }} onClick={async () => { await api("/notifications/read", { method: "POST" }); await notifications.reload(); }}>Mark all read</button>
            </div>
            <div className="card-body">
              {notifications.data?.notifications?.length ? (
                <div className="stack" style={{ gap: 10 }}>
                  {notifications.data.notifications.map((n: any) => (
                    <div key={n.id} style={{ paddingBottom: 10, borderBottom: "1px solid var(--line-soft)" }}>
                      <div className="row between">
                        <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                        <span className="tiny muted">{timeAgo(n.created_at)}</span>
                      </div>
                      {n.body && <p className="tiny muted" style={{ marginTop: 3 }}>{n.body}</p>}
                    </div>
                  ))}
                </div>
              ) : <p className="small muted">No notifications yet.</p>}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title"><ShieldCheck size={16} /> Account data</div></div>
            <div className="card-body stack" style={{ gap: 8 }}>
              <div className="row between small"><span className="muted">Role</span><span className="chip plain" style={{ cursor: "default" }}>{user.role}</span></div>
              <div className="row between small"><span className="muted">Email verified</span><span>{user.emailVerified ? "Yes" : "No"}</span></div>
              <div className="row between small"><span className="muted">Profile views</span><span>{user.views}</span></div>
              <div className="row between small"><span className="muted">Member since</span><span>{new Date(user.createdAt).toLocaleDateString()}</span></div>
              <div className="row between small"><span className="muted">Public URL</span><span className="mono tiny">/u/{user.username}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
