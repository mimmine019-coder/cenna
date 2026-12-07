import { useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  UploadCloud,
} from "lucide-react";
import { WidgetCard } from "../components/WidgetCard";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { api, postForm } from "../lib/api";
import { useToast } from "../components/Toast";

const TYPES: { value: string; label: string; hint: string }[] = [
  { value: "music", label: "Music", hint: "Highlights the profile music player" },
  { value: "discord", label: "Discord", hint: "Invite code or server name" },
  { value: "spotify", label: "Spotify", hint: "Playlist or track URL" },
  { value: "roblox", label: "Roblox", hint: "Roblox username" },
  { value: "youtube", label: "YouTube", hint: "Video or channel URL" },
  { value: "github", label: "GitHub", hint: "GitHub username" },
  { value: "social", label: "Social", hint: "A short social label" },
  { value: "text", label: "Custom text", hint: "Paragraph of text" },
  { value: "image", label: "Image", hint: "Image URL with caption" },
];

function configFields(type: string, config: Record<string, any>, setConfig: (c: Record<string, any>) => void) {
  const input = (key: string, label: string, placeholder = "") => (
    <div className="field">
      <label className="label">{label}</label>
      <input className="input" value={config[key] || ""} placeholder={placeholder} onChange={(e) => setConfig({ ...config, [key]: e.target.value })} />
    </div>
  );
  switch (type) {
    case "text":
      return (
        <div className="field">
          <label className="label">Text</label>
          <textarea className="textarea" maxLength={600} value={config.text || ""} onChange={(e) => setConfig({ ...config, text: e.target.value })} />
        </div>
      );
    case "image":
      return (
        <>
          {input("url", "Image URL", "https://…")}
          {input("caption", "Caption", "Optional caption")}
        </>
      );
    case "discord":
      return input("server", "Server / invite", "invite-code");
    case "spotify":
      return input("url", "Spotify URL", "https://open.spotify.com/…");
    case "roblox":
      return input("username", "Roblox username");
    case "youtube":
      return input("url", "YouTube URL", "https://youtube.com/watch?v=…");
    case "github":
      return input("username", "GitHub username");
    case "social":
      return input("label", "Label", "Follow me on socials");
    default:
      return <p className="hint">This widget has no extra settings.</p>;
  }
}

export default function WidgetsPage() {
  const { push } = useToast();
  const widgets = useApi<any>("/widgets");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [type, setType] = useState("text");
  const [title, setTitle] = useState("");
  const [config, setConfig] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null);
  const fileRef = useState<HTMLInputElement | null>(null)[0];

  const list = widgets.data?.widgets || [];

  function openNew() {
    setEditing(null);
    setType("text");
    setTitle("Custom text");
    setConfig({});
    setOpen(true);
  }

  function openEdit(w: any) {
    setEditing(w);
    setType(w.type);
    setTitle(w.title);
    setConfig(w.config || {});
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) await api(`/widgets/${editing.id}`, { method: "PUT", body: { title, config } });
      else await api("/widgets", { method: "POST", body: { type, title, config } });
      await widgets.reload();
      setOpen(false);
      push("success", editing ? "Widget updated" : "Widget added");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(w: any) {
    try {
      await api(`/widgets/${w.id}/toggle`, { method: "POST" });
      await widgets.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function remove() {
    if (!confirmDelete) return;
    try {
      await api(`/widgets/${confirmDelete.id}`, { method: "DELETE" });
      await widgets.reload();
      setConfirmDelete(null);
      push("success", "Widget removed");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function move(i: number, dir: -1 | 1) {
    const next = [...list];
    const target = i + dir;
    if (target < 0 || target >= next.length) return;
    [next[i], next[target]] = [next[target], next[i]];
    try {
      await api("/widgets/reorder", { method: "POST", body: { ids: next.map((w: any) => w.id) } });
      await widgets.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }

  const previewWidget = { id: 0, type, title: title || "Widget", config, visible: true, sort_order: 0 };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Profile Widgets</h1>
          <div className="sub">Add, edit, reorder and show or hide widgets on your public profile.</div>
        </div>
        <button className="btn btn-primary" onClick={openNew}><Plus size={15} /> Add widget</button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.3fr) minmax(0,0.7fr)" }}>
        <div className="stack" style={{ gap: 10 }}>
          {widgets.loading ? (
            [0, 1, 2].map((i) => <div className="skeleton" key={i} style={{ height: 74 }} />)
          ) : list.length === 0 ? (
            <div className="empty">
              <LayoutGrid />
              <strong>No widgets yet</strong>
              <span>Add Discord, GitHub, text, image or music widgets.</span>
            </div>
          ) : (
            list.map((w: any, i: number) => (
              <div className={`card ${!w.visible ? "hidden-w" : ""}`} key={w.id}>
                <div className="card-body row between" style={{ padding: 14 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <strong style={{ fontSize: 13.5 }}>{w.title}</strong>
                      <span className="chip plain" style={{ cursor: "default" }}>{w.type}</span>
                      {!w.visible && <span className="chip amber" style={{ cursor: "default" }}>hidden</span>}
                    </div>
                    <div className="tiny muted" style={{ marginTop: 3 }}>
                      {w.type === "text" ? (w.config?.text || "").slice(0, 80) : w.type === "github" || w.type === "roblox" ? `@${w.config?.username || ""}` : w.config?.url || w.config?.server || "Configured"}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
                    <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
                    <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => toggle(w)} aria-label="Toggle visibility">
                      {w.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => openEdit(w)} aria-label="Edit"><Pencil size={13} /></button>
                    <button className="icon-btn" style={{ width: 30, height: 30, color: "#fca5a5" }} onClick={() => setConfirmDelete(w)} aria-label="Delete"><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title"><LayoutGrid size={16} /> Live preview</div></div>
          <div className="card-body">
            <WidgetCard widget={previewWidget} />
            <p className="hint" style={{ marginTop: 10 }}>Preview reflects the widget you are editing.</p>
          </div>
        </div>
      </div>

      {open && (
        <Modal
          title={editing ? "Edit widget" : "Add widget"}
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={submit} disabled={busy}>{busy ? <span className="spinner" /> : null} Save widget</button>
            </>
          }
        >
          <form className="stack" onSubmit={submit}>
            <div className="form-grid">
              <div className="field">
                <label className="label">Widget type</label>
                <select
                  className="select"
                  value={type}
                  disabled={!!editing}
                  onChange={(e) => {
                    setType(e.target.value);
                    setConfig({});
                    const t = TYPES.find((x) => x.value === e.target.value);
                    if (!editing) setTitle(t?.label || "Widget");
                  }}
                >
                  {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label">Title</label>
                <input className="input" maxLength={40} value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
            </div>
            {configFields(type, config, setConfig)}
          </form>
        </Modal>
      )}

      {confirmDelete && (
        <Modal
          title="Remove widget"
          onClose={() => setConfirmDelete(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={remove}>Remove widget</button>
            </>
          }
        >
          <p className="small">Remove “{confirmDelete.title}” from your profile?</p>
        </Modal>
      )}
    </div>
  );
}
