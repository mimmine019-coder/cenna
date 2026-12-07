import { useState } from "react";
import { FileStack, Plus, Search, Star, Trash2, Pencil, Eye, Check, Globe, Lock, Save } from "lucide-react";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";
import { useAuth } from "../lib/auth";

function TemplatePreview({ config }: { config: any }) {
  const p = config?.profile || {};
  const accent = p.accent || "#9D4EDD";
  return (
    <div
      style={{
        borderRadius: 16,
        border: `1px solid ${accent}55`,
        overflow: "hidden",
        background: "#0d0a13",
        boxShadow: `0 20px 50px -30px ${accent}`,
      }}
    >
      <div
        style={{
          height: 90,
          backgroundImage: config?.bannerUrl ? `url(${config.bannerUrl})` : `linear-gradient(135deg, ${accent}66, #141020)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div style={{ padding: "0 14px 14px" }}>
        <div style={{ width: 44, height: 44, borderRadius: "50%", background: accent, marginTop: -22, border: "3px solid #0d0a13" }} />
        <div style={{ fontWeight: 700, marginTop: 6, fontSize: 13 }}>Preview profile</div>
        <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: "wrap" }}>
          <span className="chip plain" style={{ cursor: "default" }}>{p.font || "Inter"}</span>
          <span className="chip plain" style={{ cursor: "default" }}>{p.cardStyle || "glass"}</span>
          <span className="chip plain" style={{ cursor: "default" }}>{p.border || "thin"}</span>
          {p.glow && <span className="chip plain" style={{ cursor: "default" }}>glow</span>}
        </div>
        <div style={{ marginTop: 10, height: 4, borderRadius: 99, background: `linear-gradient(90deg, ${accent}, #22d3ee)` }} />
      </div>
    </div>
  );
}

export default function Templates() {
  const { push } = useToast();
  const { refresh } = useAuth();
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const list = useApi<any>(`/templates?q=${encodeURIComponent(q)}${onlyFav ? "&favorite=1" : ""}${onlyMine ? "&mine=1" : ""}`, [q, onlyFav, onlyMine]);
  const [preview, setPreview] = useState<any | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ name: "", isPublic: true });
  const [busy, setBusy] = useState(false);

  const templates = list.data?.templates || [];

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) await api(`/templates/${editing.id}`, { method: "PUT", body: form });
      else await api("/templates", { method: "POST", body: form });
      await list.reload();
      setCreateOpen(false);
      setEditing(null);
      setForm({ name: "", isPublic: true });
      push("success", editing ? "Template updated" : "Template saved from your current profile");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function apply(t: any) {
    setBusy(true);
    try {
      await api(`/templates/${t.id}/apply`, { method: "POST" });
      await refresh();
      push("success", `Template “${t.name}” applied`);
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function favorite(t: any) {
    try {
      await api(`/templates/${t.id}/favorite`, { method: "POST" });
      await list.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function remove(t: any) {
    try {
      await api(`/templates/${t.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Template deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Templates</h1>
          <div className="sub">Save your look as a template, share it publicly and apply looks from others.</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: "", isPublic: true }); setCreateOpen(true); }}>
          <Plus size={15} /> Save current look
        </button>
      </div>

      <div className="card">
        <div className="card-body row" style={{ gap: 10 }}>
          <div className="search" style={{ flex: 1, maxWidth: 320, display: "flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.035)", border: "1px solid var(--line-soft)", borderRadius: 99, padding: "8px 13px" }}>
            <Search size={14} className="muted" />
            <input
              style={{ border: 0, background: "transparent", outline: "none", color: "var(--text)", width: "100%", fontSize: 13 }}
              placeholder="Search templates…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button className={`chip ${onlyMine ? "active" : ""}`} onClick={() => setOnlyMine((v) => !v)}>My templates</button>
          <button className={`chip ${onlyFav ? "active" : ""}`} onClick={() => setOnlyFav((v) => !v)}><Star size={12} /> Favorites</button>
          <span className="tiny muted" style={{ marginLeft: "auto" }}>{templates.length} template(s)</span>
        </div>
      </div>

      {list.loading ? (
        <div className="grid grid-auto">{[0, 1, 2].map((i) => <div className="skeleton" key={i} style={{ height: 210 }} />)}</div>
      ) : templates.length === 0 ? (
        <div className="empty">
          <FileStack />
          <strong>No templates found</strong>
          <span>Save your current profile look as the first template.</span>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
          {templates.map((t: any) => (
            <div className="card" key={t.id}>
              <div className="card-body stack" style={{ gap: 10 }}>
                <TemplatePreview config={t.config} />
                <div className="row between">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div>
                    <div className="tiny muted row" style={{ gap: 5 }}>
                      {t.is_public ? <Globe size={11} /> : <Lock size={11} />}
                      {t.owner_username ? `@${t.owner_username}` : "Official"}
                    </div>
                  </div>
                  <button className={`icon-btn ${t.favorite ? "active" : ""}`} style={{ width: 30, height: 30, color: t.favorite ? "#fbbf24" : undefined }} onClick={() => favorite(t)} aria-label="Favorite">
                    <Star size={14} fill={t.favorite ? "#fbbf24" : "none"} />
                  </button>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => apply(t)} disabled={busy}>
                    <Check size={13} /> Apply
                  </button>
                  <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setPreview(t)} aria-label="Preview"><Eye size={14} /></button>
                  {t.owner_username && (
                    <>
                      <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => { setEditing(t); setForm({ name: t.name, isPublic: t.is_public }); setCreateOpen(true); }} aria-label="Edit"><Pencil size={14} /></button>
                      <button className="icon-btn" style={{ width: 30, height: 30, color: "#fca5a5" }} onClick={() => remove(t)} aria-label="Delete"><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {preview && (
        <Modal title={preview.name} onClose={() => setPreview(null)} footer={
          <>
            <button className="btn btn-ghost" onClick={() => setPreview(null)}>Close</button>
            <button className="btn btn-primary" onClick={() => { apply(preview); setPreview(null); }}><Check size={15} /> Apply template</button>
          </>
        }>
          <TemplatePreview config={preview.config} />
          <p className="hint" style={{ marginTop: 10 }}>
            Applying a template replaces your accent, font, card style, border, glow, background and animation settings.
          </p>
        </Modal>
      )}

      {createOpen && (
        <Modal
          title={editing ? "Edit template" : "Save current look"}
          onClose={() => { setCreateOpen(false); setEditing(null); }}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => { setCreateOpen(false); setEditing(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={create} disabled={busy}>{busy ? <span className="spinner" /> : <Save size={15} />} {editing ? "Save changes" : "Create template"}</button>
            </>
          }
        >
          <form className="stack" onSubmit={create}>
            <div className="field">
              <label className="label">Template name</label>
              <input className="input" required maxLength={40} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Neon Violet" />
            </div>
            <div className="row between">
              <div>
                <div className="small" style={{ fontWeight: 600 }}>Public template</div>
                <div className="hint">Other members can browse and apply it.</div>
              </div>
              <button type="button" className={`switch ${form.isPublic ? "on" : ""}`} onClick={() => setForm({ ...form, isPublic: !form.isPublic })} aria-label="Public template" />
            </div>
            {!editing && <p className="hint">Your current accent, font, card style, border, glow, animation, banner and decoration are captured.</p>}
          </form>
        </Modal>
      )}
    </div>
  );
}
