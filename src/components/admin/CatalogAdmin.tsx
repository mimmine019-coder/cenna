import { useState } from "react";
import { Plus, Trash2, Pencil, Award, Sparkles, Image as ImageIcon, UploadCloud, Check } from "lucide-react";
import { useApi } from "../../lib/useApi";
import { api, postForm } from "../../lib/api";
import { useToast } from "../../components/Toast";
import { Modal } from "../../components/Modal";
import { BadgeIcon } from "../../components/Icons";

const ICON_OPTIONS = ["Crown", "BadgeCheck", "Code2", "Palette", "PenTool", "Sparkles", "Heart", "Gift", "Zap", "Cpu", "Leaf", "Flower2", "Orbit", "Rocket", "Flame", "Snowflake", "Layers", "Flower", "Moon", "Minus"];
const CATEGORIES = ["frames", "effects", "animated", "glow", "special", "seasonal"];
const BANNER_CATEGORIES = ["anime", "abstract", "neon", "nature", "minimal", "seasonal"];

export default function CatalogAdmin({ tab }: { tab: string }) {
  if (tab === "badges") return <BadgesAdmin />;
  if (tab === "decorations") return <DecorationsAdmin />;
  return <BannersAdmin />;
}

function BadgesAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/badges");
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ slug: "", name: "", icon: "Crown", color: "#9D4EDD", description: "", hidden: false });
  const [grant, setGrant] = useState<any | null>(null);
  const [grantUser, setGrantUser] = useState("");
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ slug: "", name: "", icon: "Crown", color: "#9D4EDD", description: "", hidden: false });
    setModal("create");
  }
  function openEdit(b: any) {
    setEditing(b);
    setForm({ slug: b.slug, name: b.name, icon: b.icon, color: b.color, description: b.description, hidden: b.hidden });
    setModal("edit");
  }

  async function save() {
    setBusy(true);
    try {
      if (editing) await api(`/admin/badges/${editing.id}`, { method: "PUT", body: form });
      else await api("/admin/badges", { method: "POST", body: form });
      await list.reload();
      setModal(null);
      push("success", editing ? "Badge updated" : "Badge created");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(b: any) {
    if (!window.confirm(`Delete badge “${b.name}”?`)) return;
    try {
      await api(`/admin/badges/${b.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Badge deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function grantBadge() {
    if (!grant) return;
    setBusy(true);
    try {
      await api(`/admin/badges/${grant.id}/grant`, { method: "POST", body: { username: grantUser } });
      await list.reload();
      setGrant(null);
      setGrantUser("");
      push("success", "Badge granted");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title"><Award size={16} /> Badge catalog</div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={14} /> New badge</button>
      </div>
      <div className="card-body">
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))" }}>
          {(list.data?.badges || []).map((b: any) => (
            <div className="card" key={b.id} style={{ background: "rgba(255,255,255,0.028)" }}>
              <div className="card-body stack" style={{ gap: 8 }}>
                <div className="row between">
                  <BadgeIcon name={b.icon} color={b.color} size={38} />
                  <div className="row" style={{ gap: 4 }}>
                    <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => openEdit(b)} aria-label="Edit"><Pencil size={12} /></button>
                    <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => remove(b)} aria-label="Delete"><Trash2 size={12} /></button>
                  </div>
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{b.name}</div>
                  <div className="tiny muted">{b.slug} · {b.grants} granted</div>
                </div>
                <p className="tiny muted">{b.description}</p>
                <div className="row" style={{ gap: 6 }}>
                  {b.hidden && <span className="chip amber" style={{ cursor: "default" }}>hidden</span>}
                  <button className="btn btn-ghost btn-sm" style={{ marginLeft: "auto" }} onClick={() => setGrant(b)}><Check size={12} /> Grant</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modal && (
        <Modal
          title={editing ? "Edit badge" : "New badge"}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : null} Save badge</button>
            </>
          }
        >
          <div className="stack">
            <div className="form-grid">
              <div className="field">
                <label className="label">Slug</label>
                <input className="input" value={form.slug} disabled={!!editing} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="verified" />
              </div>
              <div className="field">
                <label className="label">Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Icon</label>
                <select className="select" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
                  {ICON_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label">Colour</label>
                <input className="input" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label className="label">Description</label>
              <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} />
            </div>
            {editing && (
              <div className="row between">
                <span className="small">Hidden from members</span>
                <button className={`switch ${form.hidden ? "on" : ""}`} onClick={() => setForm({ ...form, hidden: !form.hidden })} aria-label="Hidden" />
              </div>
            )}
            <div className="row" style={{ gap: 10 }}>
              <BadgeIcon name={form.icon} color={form.color} size={40} />
              <span className="hint">Badge preview</span>
            </div>
          </div>
        </Modal>
      )}

      {grant && (
        <Modal
          title={`Grant “${grant.name}”`}
          onClose={() => setGrant(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setGrant(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={grantBadge} disabled={busy || !grantUser.trim()}>Grant badge</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Username</label>
            <input className="input" value={grantUser} onChange={(e) => setGrantUser(e.target.value)} placeholder="cenna" />
            <span className="hint">The member receives a notification and can equip the badge.</span>
          </div>
        </Modal>
      )}
    </div>
  );
}

function DecorationsAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/decorations");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ slug: "", name: "", category: "frames", description: "", ring: "linear-gradient(135deg,#9D4EDD,#22D3EE)", glow: "#9D4EDD", icon: "Sparkles", spin: false, pulse: false });
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ slug: "", name: "", category: "frames", description: "", ring: "linear-gradient(135deg,#9D4EDD,#22D3EE)", glow: "#9D4EDD", icon: "Sparkles", spin: false, pulse: false });
    setModal(true);
  }
  function openEdit(d: any) {
    setEditing(d);
    setForm({
      slug: d.slug,
      name: d.name,
      category: d.category,
      description: d.description,
      ring: d.style?.ring || "solid",
      glow: d.style?.glow || "#9D4EDD",
      icon: d.style?.icon || "Sparkles",
      spin: !!d.style?.spin,
      pulse: !!d.style?.pulse,
    });
    setModal(true);
  }

  async function save() {
    setBusy(true);
    try {
      if (editing) await api(`/admin/decorations/${editing.id}`, { method: "PUT", body: form });
      else await api("/admin/decorations", { method: "POST", body: form });
      await list.reload();
      setModal(false);
      push("success", editing ? "Decoration updated" : "Decoration created");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(d: any) {
    if (!window.confirm(`Delete decoration “${d.name}”? Users wearing it will have it removed.`)) return;
    try {
      await api(`/admin/decorations/${d.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Decoration deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title"><Sparkles size={16} /> Decoration catalog</div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={14} /> New decoration</button>
      </div>
      <div className="card-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Preview</th><th>Name</th><th>Category</th><th>Style</th><th>Actions</th></tr></thead>
            <tbody>
              {(list.data?.decorations || []).map((d: any) => (
                <tr key={d.id}>
                  <td>
                    <span
                      className={`deco-ring ${d.style?.spin ? "spin" : ""} ${d.style?.pulse ? "pulse" : ""}`}
                      style={{ background: d.style?.ring && d.style.ring !== "solid" ? d.style.ring : `linear-gradient(135deg, ${d.style?.glow || "#9D4EDD"}, ${d.style?.glow || "#9D4EDD"}44)`, padding: 2 }}
                    >
                      <span className="avatar avatar-sm" style={{ width: 28, height: 28, background: "#1a1426" }} />
                    </span>
                  </td>
                  <td><div style={{ fontWeight: 600 }}>{d.name}</div><div className="tiny muted">{d.slug}</div></td>
                  <td><span className="chip plain" style={{ cursor: "default" }}>{d.category}</span></td>
                  <td className="tiny muted">{d.style?.icon} {d.style?.spin ? "· spin" : ""} {d.style?.pulse ? "· pulse" : ""}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => openEdit(d)} aria-label="Edit"><Pencil size={12} /></button>
                      <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => remove(d)} aria-label="Delete"><Trash2 size={12} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <Modal
          title={editing ? "Edit decoration" : "New decoration"}
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : null} Save decoration</button>
            </>
          }
        >
          <div className="stack">
            <div className="form-grid">
              <div className="field">
                <label className="label">Slug</label>
                <input className="input" value={form.slug} disabled={!!editing} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Category</label>
                <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label">Glow colour</label>
                <input className="input" type="color" value={form.glow} onChange={(e) => setForm({ ...form, glow: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label className="label">Ring (CSS gradient or “solid”)</label>
              <input className="input mono" value={form.ring} onChange={(e) => setForm({ ...form, ring: e.target.value })} />
            </div>
            <div className="field">
              <label className="label">Overlay icon</label>
              <select className="select" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
                {ICON_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            <div className="row" style={{ gap: 18 }}>
              <label className="row small" style={{ gap: 7 }}><input type="checkbox" checked={form.spin} onChange={(e) => setForm({ ...form, spin: e.target.checked })} /> Rotating</label>
              <label className="row small" style={{ gap: 7 }}><input type="checkbox" checked={form.pulse} onChange={(e) => setForm({ ...form, pulse: e.target.checked })} /> Pulsing</label>
            </div>
            <div className="field">
              <label className="label">Description</label>
              <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function BannersAdmin() {
  const { push } = useToast();
  const list = useApi<any>("/admin/banners");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: "", category: "abstract", imageUrl: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("category", form.category);
      if (file) fd.append("file", file);
      else fd.append("imageUrl", form.imageUrl);
      await postForm("/admin/banners", fd);
      await list.reload();
      setModal(false);
      setForm({ title: "", category: "abstract", imageUrl: "" });
      setFile(null);
      push("success", "Banner added to the library");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(b: any) {
    if (!window.confirm(`Delete banner “${b.title}”?`)) return;
    try {
      await api(`/admin/banners/${b.id}`, { method: "DELETE" });
      await list.reload();
      push("success", "Banner deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title"><ImageIcon size={16} /> Banner library</div>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><Plus size={14} /> Add banner</button>
      </div>
      <div className="card-body">
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
          {(list.data?.banners || []).map((b: any) => (
            <div className="banner-tile" key={b.id}>
              <div className="bt-img" style={{ backgroundImage: `url(${b.image_url})` }} />
              <div className="bt-meta">
                <span className="ellipsis">{b.title}</span>
                <em>{b.category}</em>
              </div>
              <div className="row" style={{ padding: "0 10px 10px" }}>
                <button className="btn btn-danger btn-sm" onClick={() => remove(b)}><Trash2 size={12} /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modal && (
        <Modal
          title="Add banner to library"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={create} disabled={busy}>{busy ? <span className="spinner" /> : <UploadCloud size={14} />} Add banner</button>
            </>
          }
        >
          <form className="stack" onSubmit={create}>
            <div className="form-grid">
              <div className="field">
                <label className="label">Title</label>
                <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="field">
                <label className="label">Category</label>
                <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {BANNER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label">Upload image (or use a URL below)</label>
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <div className="field">
              <label className="label">Image URL</label>
              <input className="input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://…" />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
