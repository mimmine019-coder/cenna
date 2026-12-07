import { useMemo, useRef, useState } from "react";
import { Search, UploadCloud, Check, X, Crop, Monitor, Smartphone, Image as ImageIcon } from "lucide-react";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { api, postForm } from "../lib/api";
import { useToast } from "../components/Toast";
import { useAuth } from "../lib/auth";

type CropState = { url: string; name: string; w: number; h: number; zoom: number; x: number; y: number };

export default function Banners() {
  const { push } = useToast();
  const { refresh } = useAuth();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const list = useApi<any>(`/banners?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}`, [q, category]);
  const profile = useApi<any>("/profile/me");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [crop, setCrop] = useState<CropState | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ x: number; y: number; px: number; py: number; width: number } | null>(null);

  const current = profile.data?.profile?.bannerUrl || null;
  const cover = useMemo(() => {
    if (!crop) return { size: "100% 100%", pos: "50% 50%", dw: 1500, dh: 500 };
    const base = Math.max(1500 / crop.w, 500 / crop.h);
    const dw = crop.w * base * crop.zoom;
    const dh = crop.h * base * crop.zoom;
    return {
      size: `${(dw / 1500) * 100}% ${(dh / 500) * 100}%`,
      pos: `${crop.x}% ${crop.y}%`,
      dw,
      dh,
    };
  }, [crop]);

  async function applyBanner(url: string | null) {
    setBusy(true);
    try {
      await api("/profile/me", { method: "PUT", body: { bannerUrl: url } });
      await profile.reload();
      await refresh();
      push("success", url ? "Banner applied" : "Banner removed");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  function pickFile(file: File) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setCrop({ url, name: file.name, w: img.naturalWidth, h: img.naturalHeight, zoom: 1, x: 50, y: 50 });
    img.onerror = () => push("error", "Could not read that image");
    img.src = url;
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!crop) return;
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = { x: e.clientX, y: e.clientY, px: crop.x, py: crop.y, width: rect.width };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!crop || !dragRef.current) return;
    const { x, y, px, py, width } = dragRef.current;
    const panX = Math.max(1, cover.dw - 1500);
    const panY = Math.max(1, cover.dh - 500);
    const dxOut = ((e.clientX - x) / width) * 1500;
    const dyOut = ((e.clientY - y) / (width / 3)) * 500;
    const nx = Math.min(100, Math.max(0, px - (dxOut / panX) * 100));
    const ny = Math.min(100, Math.max(0, py - (dyOut / panY) * 100));
    setCrop({ ...crop, x: Number.isFinite(nx) ? nx : 50, y: Number.isFinite(ny) ? ny : 50 });
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  async function saveCrop() {
    if (!crop) return;
    setBusy(true);
    try {
      const img = new Image();
      img.src = crop.url;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1500;
      canvas.height = 500;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not available in this browser");
      const dx = -((cover.dw - 1500) * (crop.x / 100));
      const dy = -((cover.dh - 500) * (crop.y / 100));
      ctx.drawImage(img, dx, dy, cover.dw, cover.dh);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (!blob) throw new Error("Could not crop image");
      const fd = new FormData();
      fd.append("file", new File([blob], "banner.jpg", { type: "image/jpeg" }));
      const data = await postForm<{ url: string }>("/images/single", fd);
      await applyBanner(data.url);
      URL.revokeObjectURL(crop.url);
      setCrop(null);
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Banner Gallery</h1>
          <div className="sub">Choose a free banner from the library, or upload and crop your own.</div>
        </div>
        <div className="row">
          <button className="btn btn-primary" onClick={() => fileInput.current?.click()}>
            <UploadCloud size={15} /> Upload custom banner
          </button>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && pickFile(e.target.files[0])} />
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 320px" }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title"><ImageIcon size={16} /> Current banner</div>
            <div className="row" style={{ gap: 4 }}>
              <button className={`chip ${device === "desktop" ? "active" : ""}`} onClick={() => setDevice("desktop")}><Monitor size={12} /> Desktop</button>
              <button className={`chip ${device === "mobile" ? "active" : ""}`} onClick={() => setDevice("mobile")}><Smartphone size={12} /> Mobile</button>
            </div>
          </div>
          <div className="card-body">
            <div
              style={{
                height: device === "desktop" ? 190 : 140,
                maxWidth: device === "desktop" ? "100%" : 340,
                margin: "0 auto",
                borderRadius: 16,
                border: "1px solid var(--line)",
                backgroundImage: current ? `url(${current})` : "linear-gradient(135deg,#2a1d3f,#141020)",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div className="row" style={{ marginTop: 12 }}>
              <span className="hint">{current ? "Banner is live on your public profile." : "No banner selected yet."}</span>
              {current && (
                <button className="btn btn-danger btn-sm" style={{ marginLeft: "auto" }} onClick={() => applyBanner(null)} disabled={busy}>
                  <X size={13} /> Remove banner
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title"><Search size={16} /> Find a banner</div></div>
          <div className="card-body stack">
            <div className="search" style={{ display: "flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.035)", border: "1px solid var(--line-soft)", borderRadius: 99, padding: "8px 13px" }}>
              <Search size={14} className="muted" />
              <input
                style={{ border: 0, background: "transparent", outline: "none", color: "var(--text)", width: "100%", fontSize: 13 }}
                placeholder="Search banners…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="row">
              <button className={`chip ${category === "all" ? "active" : ""}`} onClick={() => setCategory("all")}>All</button>
              {(list.data?.categories || []).map((c: string) => (
                <button key={c} className={`chip ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
            <span className="hint">{list.data?.banners?.length || 0} banners available</span>
          </div>
        </div>
      </div>

      {list.loading ? (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))" }}>
          {[0, 1, 2, 3].map((i) => <div className="skeleton" key={i} style={{ height: 140 }} />)}
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))" }}>
          {(list.data?.banners || []).map((b: any) => (
            <div key={b.id} className={`banner-tile ${current === b.image_url ? "selected" : ""}`}>
              <div className="bt-img" style={{ backgroundImage: `url(${b.image_url})` }} />
              <div className="bt-meta">
                <span className="ellipsis">{b.title}</span>
                <em>{b.category}</em>
              </div>
              <div style={{ padding: "0 10px 10px" }}>
                {current === b.image_url ? (
                  <span className="chip green" style={{ cursor: "default" }}><Check size={12} /> Applied</span>
                ) : (
                  <button className="btn btn-ghost btn-sm" style={{ width: "100%" }} onClick={() => applyBanner(b.image_url)} disabled={busy}>
                    Apply banner
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {crop && (
        <Modal
          title="Crop & resize banner"
          onClose={() => { URL.revokeObjectURL(crop.url); setCrop(null); }}
          wide
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => { URL.revokeObjectURL(crop.url); setCrop(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={saveCrop} disabled={busy}>
                {busy ? <span className="spinner" /> : <Crop size={15} />} Crop & save banner
              </button>
            </>
          }
        >
          <div className="stack">
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              style={{
                width: "100%",
                aspectRatio: "3 / 1",
                borderRadius: 14,
                border: "1px solid var(--line)",
                backgroundImage: `url(${crop.url})`,
                backgroundSize: cover.size,
                backgroundPosition: cover.pos,
                cursor: "grab",
                touchAction: "none",
              }}
              title="Drag to reposition"
            />
            <div className="row" style={{ gap: 12 }}>
              <span className="label" style={{ minWidth: 40 }}>Zoom</span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={crop.zoom}
                onChange={(e) => setCrop({ ...crop, zoom: Number(e.target.value) })}
                style={{ flex: 1, accentColor: "#9d4edd" }}
              />
              <span className="tiny muted">{crop.w}×{crop.h}</span>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <span className="label">Mobile preview</span>
              <div
                style={{
                  width: 220,
                  aspectRatio: "3 / 1",
                  borderRadius: 10,
                  border: "1px solid var(--line-soft)",
                  backgroundImage: `url(${crop.url})`,
                  backgroundSize: cover.size,
                  backgroundPosition: cover.pos,
                }}
              />
              <span className="hint">Drag the large preview to reposition. Saved as 1500×500 JPG.</span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
