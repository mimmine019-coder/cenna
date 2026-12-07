import { useEffect, useState } from "react";
import { Bell, Send, Settings, Save } from "lucide-react";
import { useApi } from "../../lib/useApi";
import { api } from "../../lib/api";
import { useToast } from "../../components/Toast";
import { timeAgo } from "../../lib/format";

export default function SettingsPanel({ tab }: { tab: "settings" | "notifications" }) {
  if (tab === "settings") return <SiteSettings />;
  return <Notifications />;
}

function SiteSettings() {
  const { push } = useToast();
  const data = useApi<any>("/admin/settings");
  const [form, setForm] = useState({ name: "CENNA PROFILE", tagline: "Customize • Connect • Share", footerNote: "100% Free", allowSignups: true });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data.data?.settings) setForm({ ...form, ...data.data.settings });
  }, [data.data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/admin/settings", { method: "PUT", body: form });
      await data.reload();
      push("success", "Site settings saved");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="card-head"><div className="card-title"><Settings size={16} /> Site configuration</div></div>
      <div className="card-body">
        <form className="stack" onSubmit={save}>
          <div className="form-grid">
            <div className="field">
              <label className="label">Site name</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label className="label">Tagline</label>
              <input className="input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </div>
            <div className="field">
              <label className="label">Footer note</label>
              <input className="input" value={form.footerNote} onChange={(e) => setForm({ ...form, footerNote: e.target.value })} />
            </div>
            <div className="field">
              <label className="label">New signups</label>
              <div className="row between" style={{ paddingTop: 6 }}>
                <span className="small muted">Allow new accounts</span>
                <button type="button" className={`switch ${form.allowSignups ? "on" : ""}`} onClick={() => setForm({ ...form, allowSignups: !form.allowSignups })} aria-label="Allow signups" />
              </div>
            </div>
          </div>
          <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}><Save size={15} /> Save settings</button>
        </form>
      </div>
    </div>
  );
}

function Notifications() {
  const { push } = useToast();
  const list = useApi<any>("/admin/notifications");
  const users = useApi<any>("/admin/users");
  const [form, setForm] = useState({ title: "", body: "", userId: "" });
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/admin/notifications", {
        method: "POST",
        body: { title: form.title, body: form.body, ...(form.userId ? { userId: Number(form.userId) } : {}) },
      });
      setForm({ title: "", body: "", userId: "" });
      await list.reload();
      push("success", "Notification sent");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}>
      <div className="card">
        <div className="card-head"><div className="card-title"><Send size={16} /> Send notification</div></div>
        <div className="card-body">
          <form className="stack" onSubmit={send}>
            <div className="field">
              <label className="label">Title</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={80} required />
            </div>
            <div className="field">
              <label className="label">Message</label>
              <textarea className="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={500} />
            </div>
            <div className="field">
              <label className="label">Recipient</label>
              <select className="select" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                <option value="">All users (broadcast)</option>
                {(users.data?.users || []).map((u: any) => (
                  <option key={u.id} value={u.id}>@{u.username} — {u.display_name}</option>
                ))}
              </select>
            </div>
            <button className="btn btn-primary" style={{ alignSelf: "flex-start" }} disabled={busy}><Send size={15} /> Send</button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><div className="card-title"><Bell size={16} /> Recent notifications</div></div>
        <div className="card-body">
          {list.data?.notifications?.length ? (
            <div className="stack" style={{ gap: 10 }}>
              {list.data.notifications.map((n: any) => (
                <div key={n.id} style={{ paddingBottom: 10, borderBottom: "1px solid var(--line-soft)" }}>
                  <div className="row between">
                    <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                    <span className="tiny muted">{timeAgo(n.created_at)}</span>
                  </div>
                  <p className="tiny muted" style={{ marginTop: 3 }}>{n.body}</p>
                  <span className="chip plain" style={{ cursor: "default", marginTop: 6 }}>{n.username ? `@${n.username}` : "broadcast"}</span>
                </div>
              ))}
            </div>
          ) : <p className="small muted">No notifications sent yet.</p>}
        </div>
      </div>
    </div>
  );
}
