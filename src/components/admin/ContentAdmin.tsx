import { useState } from "react";
import { Music, LayoutGrid, FileStack, Flag, FolderOpen, Trash2, Globe, Lock } from "lucide-react";
import { useApi } from "../../lib/useApi";
import { api } from "../../lib/api";
import { useToast } from "../../components/Toast";
import { timeAgo, bytes } from "../../lib/format";

export default function ContentAdmin({ tab }: { tab: string }) {
  if (tab === "music") return <MusicAdmin />;
  if (tab === "widgets") return <WidgetsAdmin />;
  if (tab === "templates") return <TemplatesAdmin />;
  if (tab === "reports") return <ReportsAdmin />;
  return <UploadsAdmin />;
}

function MusicAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/music");
  async function remove(t: any) {
    if (!window.confirm(`Delete “${t.title}” by @${t.username}?`)) return;
    try {
      await api(`/admin/music/${t.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Track deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }
  return (
    <div className="card">
      <div className="card-head"><div className="card-title"><Music size={16} /> Music</div><span className="tiny muted">{list.data?.tracks?.length || 0} tracks</span></div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Title</th><th>Artist</th><th>Owner</th><th>Plays</th><th>Actions</th></tr></thead>
            <tbody>
              {(list.data?.tracks || []).map((t: any) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 600 }}>{t.title}</td>
                  <td className="tiny muted">{t.artist || "—"}</td>
                  <td>@{t.username}</td>
                  <td>{t.plays}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <a className="btn btn-ghost btn-sm" href={t.audio_url} target="_blank" rel="noreferrer">Play</a>
                      <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => remove(t)} aria-label="Delete"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.data?.tracks?.length && <p className="small muted">No music uploaded yet.</p>}
      </div>
    </div>
  );
}

function WidgetsAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/widgets");
  async function remove(w: any) {
    if (!window.confirm(`Delete widget “${w.title}” from @${w.username}?`)) return;
    try {
      await api(`/admin/widgets/${w.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Widget deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }
  return (
    <div className="card">
      <div className="card-head"><div className="card-title"><LayoutGrid size={16} /> Widgets</div><span className="tiny muted">{list.data?.widgets?.length || 0} widgets</span></div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Title</th><th>Type</th><th>Owner</th><th>Visible</th><th>Actions</th></tr></thead>
            <tbody>
              {(list.data?.widgets || []).map((w: any) => (
                <tr key={w.id}>
                  <td style={{ fontWeight: 600 }}>{w.title}</td>
                  <td><span className="chip plain" style={{ cursor: "default" }}>{w.type}</span></td>
                  <td>@{w.username}</td>
                  <td>{w.visible ? "Yes" : "No"}</td>
                  <td>
                    <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => remove(w)} aria-label="Delete"><Trash2 size={13} /></button>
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

function TemplatesAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/templates");
  async function toggle(t: any) {
    try {
      await api(`/admin/templates/${t.id}`, { method: "PATCH", body: { isPublic: !t.is_public } });
      await list.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }
  async function remove(t: any) {
    if (!window.confirm(`Delete template “${t.name}”?`)) return;
    try {
      await api(`/admin/templates/${t.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Template deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }
  return (
    <div className="card">
      <div className="card-head"><div className="card-title"><FileStack size={16} /> Templates</div><span className="tiny muted">{list.data?.templates?.length || 0} templates</span></div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Owner</th><th>Visibility</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {(list.data?.templates || []).map((t: any) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 600 }}>{t.name}</td>
                  <td>{t.owner ? `@${t.owner}` : "Official"}</td>
                  <td>
                    <span className={`chip ${t.is_public ? "green" : "plain"}`} style={{ cursor: "default" }}>
                      {t.is_public ? <Globe size={11} /> : <Lock size={11} />} {t.is_public ? "public" : "private"}
                    </span>
                  </td>
                  <td className="tiny muted">{timeAgo(t.created_at)}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => toggle(t)}>{t.is_public ? "Hide" : "Publish"}</button>
                      <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => remove(t)} aria-label="Delete"><Trash2 size={13} /></button>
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

function ReportsAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/reports");
  async function setStatus(r: any, status: string) {
    try {
      await api(`/admin/reports/${r.id}`, { method: "PATCH", body: { status } });
      await list.reload();
      push("success", "Report updated");
    } catch (err: any) {
      push("error", err.message);
    }
  }
  return (
    <div className="card">
      <div className="card-head"><div className="card-title"><Flag size={16} /> Reports</div><span className="tiny muted">{list.data?.reports?.length || 0} reports</span></div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Target</th><th>Reason</th><th>Reporter</th><th>When</th><th>Status</th></tr></thead>
            <tbody>
              {(list.data?.reports || []).map((r: any) => (
                <tr key={r.id}>
                  <td>{r.target_label || `${r.target_type} #${r.target_id}`}</td>
                  <td className="ellipsis" style={{ maxWidth: 320 }}>{r.reason}</td>
                  <td>{r.reporter ? `@${r.reporter}` : "—"}</td>
                  <td className="tiny muted">{timeAgo(r.created_at)}</td>
                  <td>
                    <select className="select" style={{ padding: "4px 8px", fontSize: 11.5, width: 120 }} value={r.status} onChange={(e) => setStatus(r, e.target.value)}>
                      <option value="open">open</option>
                      <option value="reviewing">reviewing</option>
                      <option value="resolved">resolved</option>
                      <option value="dismissed">dismissed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.data?.reports?.length && <p className="small muted">No reports.</p>}
      </div>
    </div>
  );
}

function UploadsAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/uploads");
  async function remove(img: any) {
    if (!window.confirm(`Delete upload “${img.name}” from @${img.username}?`)) return;
    try {
      await api(`/admin/uploads/${img.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Upload deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }
  return (
    <div className="card">
      <div className="card-head"><div className="card-title"><FolderOpen size={16} /> Uploads</div><span className="tiny muted">{list.data?.uploads?.length || 0} files</span></div>
      <div className="card-body">
        <div className="image-grid">
          {(list.data?.uploads || []).map((img: any) => (
            <div className="image-tile" key={img.id}>
              <div className="it-img" style={{ backgroundImage: `url(${img.url})` }} />
              <div className="it-meta"><span className="ellipsis">{img.name}</span></div>
              <div className="tiny muted" style={{ padding: "0 10px 6px" }}>@{img.username} · {bytes(img.size)}</div>
              <div className="it-actions">
                <a className="icon-btn" style={{ width: 27, height: 27 }} href={img.url} target="_blank" rel="noreferrer" aria-label="Open">↗</a>
                <button className="icon-btn" style={{ width: 27, height: 27, color: "#fca5a5" }} onClick={() => remove(img)} aria-label="Delete"><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
