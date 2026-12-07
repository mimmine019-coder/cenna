import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Save,
  Eye,
  UploadCloud,
  ExternalLink,
  Copy,
  Send,
  Globe,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  Link2,
  Palette,
  Sparkles,
  UserPen,
  Image as ImageIcon,
  Check,
} from "lucide-react";
import { Avatar } from "../components/Avatar";
import { Modal } from "../components/Modal";
import { PlatformIcon } from "../components/Icons";
import { useApi } from "../lib/useApi";
import { useAuth } from "../lib/auth";
import { api, postForm } from "../lib/api";
import { useToast } from "../components/Toast";
import { PLATFORM_LABELS } from "../lib/format";

const ACCENTS = ["#9D4EDD", "#8B5CF6", "#22D3EE", "#F472B6", "#34D399", "#FBBF24", "#F87171"];
const FONTS = ["Inter", "Space Grotesk"];
const FONT_STACK: Record<string, string> = {
  Inter: '"Inter", system-ui, sans-serif',
  "Space Grotesk": '"Space Grotesk", "Inter", sans-serif',
};

type Form = {
  displayName: string;
  username: string;
  bio: string;
  location: string;
  avatarUrl: string;
  bannerUrl: string;
  profile: {
    accent: string;
    cardStyle: string;
    border: string;
    glow: boolean;
    font: string;
    animation: string;
    background: string;
    tagline: string;
    cursor: string;
    clickSound: boolean;
    enterScreen: boolean;
  };
};

const EMPTY: Form = {
  displayName: "",
  username: "",
  bio: "",
  location: "",
  avatarUrl: "",
  bannerUrl: "",
  profile: {
    accent: "#9D4EDD",
    cardStyle: "glass",
    border: "thin",
    glow: true,
    font: "Inter",
    animation: "fade",
    background: "aurora",
    tagline: "",
    cursor: "default",
    clickSound: false,
    enterScreen: false,
  },
};

function Preview({ form, badges, socials, scale = 1 }: { form: Form; badges: any[]; socials: any[]; scale?: number }) {
  const accent = form.profile.accent;
  return (
    <div
      className="preview-frame"
      style={{
        borderColor: `${accent}66`,
        boxShadow: form.profile.glow ? `0 0 0 1px ${accent}44, 0 24px 60px -30px ${accent}cc` : undefined,
        fontFamily: FONT_STACK[form.profile.font] || FONT_STACK.Inter,
      }}
    >
      <div
        className="pbanner"
        style={{
          backgroundImage: form.bannerUrl ? `url(${form.bannerUrl})` : `linear-gradient(135deg, ${accent}55, #141020)`,
        }}
      />
      <div className="pbody">
        <div className="pavatar">
          <Avatar src={form.avatarUrl || null} name={form.displayName || "?"} size="lg" showIcon={false} />
        </div>
        <div className="pname" style={{ color: "#fff" }}>
          {form.displayName || "Your name"}
          <Check size={15} style={{ color: accent }} />
        </div>
        <div className="pmeta">@{form.username || "username"}</div>
        {form.profile.tagline && <div className="pmeta" style={{ color: accent, marginTop: 2 }}>{form.profile.tagline}</div>}
        <div className="pbio">{form.bio || "Your description will appear here."}</div>
        {badges.length > 0 && (
          <div className="badge-row">
            {badges.slice(0, 3).map((b: any) => (
              <span className="badge-pill" key={b.id} style={{ color: b.color, borderColor: `${b.color}55`, fontSize: 9.5 }}>
                {b.name}
              </span>
            ))}
          </div>
        )}
        {socials.length > 0 && (
          <div className="social-row" style={{ marginTop: 10 }}>
            {socials.slice(0, 6).map((s: any) => (
              <span className="social-btn" key={s.id} style={{ width: 30, height: 30 }}>
                <PlatformIcon platform={s.platform} size={13} />
              </span>
            ))}
          </div>
        )}
        <div style={{ marginTop: 12, height: 4, borderRadius: 99, background: `linear-gradient(90deg, ${accent}, #22d3ee)` }} />
      </div>
    </div>
  );
}

export default function Editor() {
  const { refresh } = useAuth();
  const { push } = useToast();
  const profile = useApi<any>("/profile/me");
  const socialsApi = useApi<any>("/social");
  const [form, setForm] = useState<Form>(EMPTY);
  const [init, setInit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newLink, setNewLink] = useState({ platform: "discord", url: "" });
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  const p = profile.data?.profile;

  useEffect(() => {
    if (!p || init) return;
    setForm({
      displayName: p.displayName || "",
      username: p.username || "",
      bio: p.bio || "",
      location: p.location || "",
      avatarUrl: p.avatarUrl || "",
      bannerUrl: p.bannerUrl || "",
      profile: { ...EMPTY.profile, ...(p.profile || {}) },
    });
    setInit(true);
  }, [p, init]);

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function setP(key: keyof Form["profile"], value: any) {
    setForm((f) => ({ ...f, profile: { ...f.profile, [key]: value } }));
  }

  async function upload(kind: "avatar" | "banner", file: File) {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const data = await postForm<{ url: string }>("/images/single", fd);
      if (kind === "avatar") set("avatarUrl", data.url);
      else set("bannerUrl", data.url);
      push("success", `${kind === "avatar" ? "Avatar" : "Banner"} uploaded — remember to save`);
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function save() {
    setBusy(true);
    try {
      await api("/profile/me", {
        method: "PUT",
        body: {
          displayName: form.displayName,
          username: form.username,
          bio: form.bio,
          location: form.location,
          avatarUrl: form.avatarUrl || null,
          bannerUrl: form.bannerUrl || null,
          profile: form.profile,
        },
      });
      push("success", "Changes saved");
      await profile.reload();
      await refresh();
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function publish(next: boolean) {
    setBusy(true);
    try {
      await api("/profile/publish", { method: "POST", body: { published: next } });
      push("success", next ? "Profile published — your link is live" : "Profile unpublished");
      await profile.reload();
      await refresh();
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/u/${form.username}`);
      push("success", "Profile link copied");
    } catch {
      push("error", "Could not copy link");
    }
  }

  async function addLink(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/social", { method: "POST", body: newLink });
      setNewLink({ platform: "discord", url: "" });
      await socialsApi.reload();
      await profile.reload();
      push("success", "Social link added");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function removeLink(id: number) {
    try {
      await api(`/social/${id}`, { method: "DELETE" });
      await socialsApi.reload();
      await profile.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function moveLink(index: number, dir: -1 | 1) {
    const list = [...(socialsApi.data?.links || [])];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    try {
      await api("/social/reorder", { method: "POST", body: { ids: list.map((l: any) => l.id) } });
      socialsApi.setData({ links: list } as any);
      await profile.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }

  if (!p) {
    return (
      <div className="stack">
        <div className="skeleton" style={{ height: 60 }} />
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    );
  }

  const badges = p.badges || [];
  const socials = socialsApi.data?.links || [];

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Profile Editor</h1>
          <div className="sub">Design your page with a live preview, then publish it.</div>
        </div>
        <div className="row">
          <span className={`chip ${p.published ? "green" : "amber"}`} style={{ cursor: "default" }}>
            {p.published ? "Published" : "Draft"}
          </span>
          <button className="btn btn-ghost" onClick={() => document.getElementById("identity")?.scrollIntoView({ behavior: "smooth" })}>
            <UserPen size={15} /> Edit Profile
          </button>
        </div>
      </div>

      <div className="editor-grid">
        <div className="stack" style={{ gap: 16 }}>
          {/* Identity */}
          <div className="card" id="identity">
            <div className="card-head"><div className="card-title"><UserPen size={16} /> Identity</div></div>
            <div className="card-body stack">
              <div className="row" style={{ gap: 16 }}>
                <Avatar src={form.avatarUrl || null} name={form.displayName || "?"} size="lg" />
                <div className="stack" style={{ gap: 8 }}>
                  <div className="row">
                    <button className="btn btn-ghost btn-sm" onClick={() => avatarInput.current?.click()}>
                      <UploadCloud size={14} /> Upload avatar
                    </button>
                    {form.avatarUrl && (
                      <button className="btn btn-danger btn-sm" onClick={() => set("avatarUrl", "")}>Remove</button>
                    )}
                  </div>
                  <span className="hint">JPG, PNG, WEBP or GIF · up to 12 MB</span>
                  <input
                    ref={avatarInput}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => e.target.files?.[0] && upload("avatar", e.target.files[0])}
                  />
                </div>
              </div>

              <div className="form-grid">
                <div className="field">
                  <label className="label">Display name</label>
                  <input className="input" maxLength={40} value={form.displayName} onChange={(e) => set("displayName", e.target.value)} />
                </div>
                <div className="field">
                  <label className="label">Username</label>
                  <input className="input" maxLength={20} value={form.username} onChange={(e) => set("username", e.target.value.toLowerCase())} />
                  <span className="hint">Your public URL: /u/{form.username || "username"}</span>
                </div>
                <div className="field full">
                  <label className="label">Description</label>
                  <textarea className="textarea" maxLength={300} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Tell visitors about yourself" />
                </div>
                <div className="field">
                  <label className="label">Location</label>
                  <input className="input" maxLength={60} value={form.location} onChange={(e) => set("location", e.target.value)} />
                </div>
                <div className="field">
                  <label className="label">Tagline</label>
                  <input className="input" maxLength={100} value={form.profile.tagline} onChange={(e) => setP("tagline", e.target.value)} placeholder="Welcome to my profile ✨" />
                </div>
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div className="card">
            <div className="card-head"><div className="card-title"><Palette size={16} /> Appearance</div></div>
            <div className="card-body stack">
              <div className="field">
                <span className="label">Accent colour</span>
                <div className="color-row">
                  {ACCENTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`color-swatch ${form.profile.accent === c ? "active" : ""}`}
                      style={{ background: c }}
                      onClick={() => setP("accent", c)}
                      aria-label={`Accent ${c}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={form.profile.accent}
                    onChange={(e) => setP("accent", e.target.value)}
                    style={{ width: 34, height: 30, background: "transparent", border: 0 }}
                    aria-label="Custom accent"
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label className="label">Font</label>
                  <select className="select" value={form.profile.font} onChange={(e) => setP("font", e.target.value)}>
                    {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="label">Card style</label>
                  <select className="select" value={form.profile.cardStyle} onChange={(e) => setP("cardStyle", e.target.value)}>
                    <option value="glass">Glass</option>
                    <option value="soft">Soft</option>
                    <option value="flat">Flat</option>
                    <option value="outline">Outline</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Border</label>
                  <select className="select" value={form.profile.border} onChange={(e) => setP("border", e.target.value)}>
                    <option value="thin">Thin</option>
                    <option value="neon">Neon</option>
                    <option value="double">Double</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Animation</label>
                  <select className="select" value={form.profile.animation} onChange={(e) => setP("animation", e.target.value)}>
                    <option value="fade">Fade in</option>
                    <option value="slide">Slide in</option>
                    <option value="zoom">Zoom in</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Background effect</label>
                  <select className="select" value={form.profile.background} onChange={(e) => setP("background", e.target.value)}>
                    <option value="aurora">Aurora</option>
                    <option value="grid">Cyber grid</option>
                    <option value="stars">Stars</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Custom cursor</label>
                  <select className="select" value={form.profile.cursor} onChange={(e) => setP("cursor", e.target.value)}>
                    <option value="default">Default</option>
                    <option value="crosshair">Crosshair</option>
                    <option value="pointer">Pointer</option>
                  </select>
                </div>
              </div>

              <div className="stack" style={{ gap: 10 }}>
                {[
                  { key: "glow", label: "Glow effect", hint: "Soft glow around cards and avatar" },
                  { key: "clickSound", label: "Click sound", hint: "Subtle sound when visitors click on your profile" },
                  { key: "enterScreen", label: "Enter screen", hint: "Show a welcome overlay when visitors open your page" },
                ].map((row) => (
                  <div className="row between" key={row.key}>
                    <div>
                      <div className="small" style={{ fontWeight: 600 }}>{row.label}</div>
                      <div className="hint">{row.hint}</div>
                    </div>
                    <button
                      type="button"
                      className={`switch ${(form.profile as any)[row.key] ? "on" : ""}`}
                      onClick={() => setP(row.key as any, !(form.profile as any)[row.key])}
                      aria-label={row.label}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Banner */}
          <div className="card">
            <div className="card-head">
              <div className="card-title"><ImageIcon size={16} /> Background & Banner</div>
              <Link className="tiny" style={{ color: "#c084fc" }} to="/dashboard/banners">Open banner library</Link>
            </div>
            <div className="card-body stack">
              <div
                style={{
                  height: 120,
                  borderRadius: 14,
                  backgroundImage: form.bannerUrl ? `url(${form.bannerUrl})` : "linear-gradient(135deg,#2a1d3f,#141020)",
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  border: "1px solid var(--line-soft)",
                }}
              />
              <div className="row">
                <button className="btn btn-ghost btn-sm" onClick={() => bannerInput.current?.click()}>
                  <UploadCloud size={14} /> Upload banner
                </button>
                {form.bannerUrl && <button className="btn btn-danger btn-sm" onClick={() => set("bannerUrl", "")}>Remove banner</button>}
                <input
                  ref={bannerInput}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => e.target.files?.[0] && upload("banner", e.target.files[0])}
                />
              </div>
            </div>
          </div>

          {/* Social links */}
          <div className="card">
            <div className="card-head">
              <div className="card-title"><Globe size={16} /> Social Links</div>
              <span className="tiny muted">{socials.length} link(s)</span>
            </div>
            <div className="card-body stack">
              <form className="mini-form" onSubmit={addLink}>
                <div className="field">
                  <label className="label">Platform</label>
                  <select className="select" value={newLink.platform} onChange={(e) => setNewLink({ ...newLink, platform: e.target.value })}>
                    {Object.entries(PLATFORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div className="field" style={{ flex: 1 }}>
                  <label className="label">URL</label>
                  <input className="input" placeholder="https://…" value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} required />
                </div>
                <button className="btn btn-primary"><Plus size={15} /> Add</button>
              </form>

              {socials.length === 0 ? (
                <p className="small muted">No links yet — add Discord, YouTube, GitHub and more.</p>
              ) : (
                <div className="stack" style={{ gap: 6 }}>
                  {socials.map((s: any, i: number) => (
                    <div className="row between" key={s.id} style={{ padding: "6px 8px", borderRadius: 9, background: "rgba(255,255,255,0.03)" }}>
                      <div className="row" style={{ gap: 8, minWidth: 0 }}>
                        <span className="quick-link" style={{ width: 30, height: 30 }}><PlatformIcon platform={s.platform} size={14} /></span>
                        <div style={{ minWidth: 0 }}>
                          <div className="small" style={{ fontWeight: 600 }}>{PLATFORM_LABELS[s.platform] || s.platform}</div>
                          <div className="tiny muted ellipsis" style={{ maxWidth: 260 }}>{s.url}</div>
                        </div>
                      </div>
                      <div className="row" style={{ gap: 4 }}>
                        <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => moveLink(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
                        <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => moveLink(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
                        <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => removeLink(s.id)} aria-label="Delete"><Trash2 size={13} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Preview + actions */}
        <div className="stack preview-panel" style={{ gap: 14 }}>
          <div className="card">
            <div className="card-head">
              <div className="card-title"><Sparkles size={16} /> Live Preview</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setPreviewOpen(true)}><Eye size={14} /> Preview</button>
            </div>
            <div className="card-body">
              <Preview form={form} badges={badges} socials={socials} />
              <div className="hint" style={{ marginTop: 10 }}>
                Preview updates as you type. Publish to make it visible at /u/{form.username || "username"}.
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body stack" style={{ gap: 8 }}>
              <button className="btn btn-primary btn-block" onClick={save} disabled={busy}>
                {busy ? <span className="spinner" /> : <Save size={16} />} Save Changes
              </button>
              <a className="view-profile-btn btn-block" href={`/u/${form.username}`} target="_blank" rel="noreferrer" style={{ width: "100%" }}>
                View Profile <ExternalLink size={18} />
              </a>
              <button className="btn btn-ghost btn-block" onClick={copyLink}><Copy size={15} /> Copy Profile Link</button>
              {p.published ? (
                <div className="stack" style={{ gap: 6 }}>
                  <button className="btn btn-ghost btn-block" onClick={() => publish(true)} disabled={busy}><Send size={15} /> Republish</button>
                  <button className="btn btn-danger btn-block" onClick={() => publish(false)} disabled={busy}>Unpublish</button>
                </div>
              ) : (
                <button className="btn btn-primary btn-block" onClick={() => publish(true)} disabled={busy}><Send size={15} /> Publish</button>
              )}
            </div>
          </div>
        </div>
      </div>

      {previewOpen && (
        <Modal title="Profile preview" onClose={() => setPreviewOpen(false)} footer={<button className="btn btn-primary" onClick={() => setPreviewOpen(false)}>Close</button>}>
          <Preview form={form} badges={badges} socials={socials} />
        </Modal>
      )}
    </div>
  );
}
