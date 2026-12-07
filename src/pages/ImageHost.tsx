import { useRef, useState } from "react";
import {
  FolderOpen,
  FolderPlus,
  Search,
  UploadCloud,
  Copy,
  Download,
  Pencil,
  Trash2,
  FolderInput,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { api, postForm } from "../lib/api";
import { useToast } from "../components/Toast";
import { bytes } from "../lib/format";

export default function ImageHost() {
  const { push } = useToast();
  const [folder, setFolder] = useState<string>("all");
  const [q, setQ] = useState("");
  const folders = useApi<any>("/images/folders");
  const images = useApi<any>(`/images?q=${encodeURIComponent(q)}&folder=${folder}`, [q, folder]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<any | null>(null);
  const [renaming, setRenaming] = useState<any | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [moving, setMoving] = useState<any | null>(null);
  const [moveFolder, setMoveFolder] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null);
  const [folderModal, setFolderModal] = useState(false);
  const [folderName, setFolderName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const list = images.data?.images || [];
  const folderList = folders.data?.folders || [];
  const targetFolder = folder !== "all" && folder !== "none" ? Number(folder) : null;

  async function uploadFiles(files: FileList | File[]) {
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!arr.length) return;
    setBusy(true);
    try {
      const fd = new FormData();
      arr.slice(0, 10).forEach((f) => fd.append("files", f));
      if (targetFolder) fd.append("folderId", String(targetFolder));
      await postForm("/images/upload", fd);
      await images.reload();
      await folders.reload();
      push("success", `${arr.length} image(s) uploaded`);
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(img: any) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${img.url}`);
      push("success", "Image link copied");
    } catch {
      push("error", "Could not copy link");
    }
  }

  async function rename() {
    if (!renaming) return;
    try {
      await api(`/images/${renaming.id}`, { method: "PUT", body: { name: renameValue, folderId: renaming.folder_id } });
      await images.reload();
      setRenaming(null);
      push("success", "Image renamed");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function move() {
    if (!moving) return;
    try {
      await api(`/images/${moving.id}`, {
        method: "PUT",
        body: { name: moving.name, folderId: moveFolder ? Number(moveFolder) : null },
      });
      await images.reload();
      await folders.reload();
      setMoving(null);
      push("success", "Image moved");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function remove() {
    if (!confirmDelete) return;
    try {
      await api(`/images/${confirmDelete.id}`, { method: "DELETE" });
      await images.reload();
      await folders.reload();
      setConfirmDelete(null);
      push("success", "Image deleted");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function createFolder(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/images/folders", { method: "POST", body: { name: folderName } });
      setFolderName("");
      setFolderModal(false);
      await folders.reload();
      push("success", "Folder created");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function deleteFolder(id: number) {
    try {
      await api(`/images/folders/${id}`, { method: "DELETE" });
      if (folder === String(id)) setFolder("all");
      await folders.reload();
      await images.reload();
      push("success", "Folder deleted — images moved to Uncategorized");
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Image Host</h1>
          <div className="sub">Upload images to real storage, organise folders and copy shareable links.</div>
        </div>
        <button className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={busy}>
          <UploadCloud size={15} /> Upload images
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "220px minmax(0,1fr)", alignItems: "start" }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title"><FolderOpen size={16} /> Folders</div>
            <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setFolderModal(true)} aria-label="New folder"><FolderPlus size={14} /></button>
          </div>
          <div className="card-body tight">
            <div className="folder-list">
              <div className={`folder-item ${folder === "all" ? "active" : ""}`} onClick={() => setFolder("all")}>
                <FolderOpen /> All images <span className="count">{list.length}</span>
              </div>
              <div className={`folder-item ${folder === "none" ? "active" : ""}`} onClick={() => setFolder("none")}>
                <ImageIcon /> Uncategorized
              </div>
              {folderList.map((f: any) => (
                <div className={`folder-item ${folder === String(f.id) ? "active" : ""}`} key={f.id} onClick={() => setFolder(String(f.id))}>
                  <FolderOpen /> <span className="ellipsis">{f.name}</span>
                  <span className="count">{f.count}</span>
                  <button
                    className="icon-btn"
                    style={{ width: 22, height: 22 }}
                    onClick={(e) => { e.stopPropagation(); deleteFolder(f.id); }}
                    aria-label={`Delete folder ${f.name}`}
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: 14 }}>
          <div
            className={`dropzone ${drag ? "drag" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); uploadFiles(e.dataTransfer.files); }}
            onClick={() => fileRef.current?.click()}
          >
            <UploadCloud />
            <div style={{ fontWeight: 600, fontSize: 13 }}>Drag & drop images here</div>
            <div className="tiny muted">or click to browse · JPG, PNG, WEBP, GIF · up to 10 files at once</div>
          </div>

          <div className="card">
            <div className="card-body row" style={{ gap: 10 }}>
              <div className="search" style={{ flex: 1, display: "flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.035)", border: "1px solid var(--line-soft)", borderRadius: 99, padding: "8px 13px" }}>
                <Search size={14} className="muted" />
                <input
                  style={{ border: 0, background: "transparent", outline: "none", color: "var(--text)", width: "100%", fontSize: 13 }}
                  placeholder="Search images…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <span className="tiny muted">{list.length} image(s)</span>
            </div>
          </div>

          {images.loading ? (
            <div className="image-grid">{[0, 1, 2, 3].map((i) => <div className="skeleton" key={i} style={{ height: 170 }} />)}</div>
          ) : list.length === 0 ? (
            <div className="empty">
              <ImageIcon />
              <strong>No images here yet</strong>
              <span>Upload your first image to get a permanent link.</span>
            </div>
          ) : (
            <div className="image-grid">
              {list.map((img: any) => (
                <div className="image-tile" key={img.id}>
                  <div className="it-img" style={{ backgroundImage: `url(${img.url})` }} onClick={() => setPreview(img)} />
                  <div className="it-meta">
                    <span title={img.name}>{img.name}</span>
                  </div>
                  <div className="it-actions">
                    <button className="icon-btn" style={{ width: 27, height: 27 }} onClick={() => copyLink(img)} aria-label="Copy link" title="Copy link"><Copy size={12} /></button>
                    <a className="icon-btn" style={{ width: 27, height: 27 }} href={img.url} download={img.name} aria-label="Download" title="Download"><Download size={12} /></a>
                    <button className="icon-btn" style={{ width: 27, height: 27 }} onClick={() => { setRenaming(img); setRenameValue(img.name); }} aria-label="Rename" title="Rename"><Pencil size={12} /></button>
                    <button className="icon-btn" style={{ width: 27, height: 27 }} onClick={() => { setMoving(img); setMoveFolder(img.folder_id ? String(img.folder_id) : ""); }} aria-label="Move" title="Move to folder"><FolderInput size={12} /></button>
                    <button className="icon-btn" style={{ width: 27, height: 27, color: "#fca5a5" }} onClick={() => setConfirmDelete(img)} aria-label="Delete" title="Delete"><Trash2 size={12} /></button>
                  </div>
                  <div className="tiny muted" style={{ padding: "0 10px 8px" }}>{bytes(img.size)} · {img.folder_name || "Uncategorized"}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {preview && (
        <Modal title={preview.name} onClose={() => setPreview(null)} wide footer={
          <>
            <button className="btn btn-ghost" onClick={() => copyLink(preview)}><Copy size={14} /> Copy link</button>
            <a className="btn btn-primary" href={preview.url} target="_blank" rel="noreferrer"><Download size={14} /> Open original</a>
          </>
        }>
          <img src={preview.url} alt={preview.name} style={{ width: "100%", borderRadius: 12 }} />
          <p className="hint" style={{ marginTop: 10 }}>{window.location.origin}{preview.url}</p>
        </Modal>
      )}

      {renaming && (
        <Modal title="Rename image" onClose={() => setRenaming(null)} footer={
          <>
            <button className="btn btn-ghost" onClick={() => setRenaming(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={rename}>Save name</button>
          </>
        }>
          <div className="field">
            <label className="label">Image name</label>
            <input className="input" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} maxLength={80} />
          </div>
        </Modal>
      )}

      {moving && (
        <Modal title="Move to folder" onClose={() => setMoving(null)} footer={
          <>
            <button className="btn btn-ghost" onClick={() => setMoving(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={move}>Move image</button>
          </>
        }>
          <div className="field">
            <label className="label">Destination folder</label>
            <select className="select" value={moveFolder} onChange={(e) => setMoveFolder(e.target.value)}>
              <option value="">Uncategorized</option>
              {folderList.map((f: any) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Delete image" onClose={() => setConfirmDelete(null)} footer={
          <>
            <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={remove}>Delete permanently</button>
          </>
        }>
          <p className="small">Delete “{confirmDelete.name}”? Links using this image will stop working.</p>
        </Modal>
      )}

      {folderModal && (
        <Modal title="New folder" onClose={() => setFolderModal(false)} footer={
          <>
            <button className="btn btn-ghost" onClick={() => setFolderModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createFolder}>Create folder</button>
          </>
        }>
          <form className="field" onSubmit={createFolder}>
            <label className="label">Folder name</label>
            <input className="input" value={folderName} onChange={(e) => setFolderName(e.target.value)} maxLength={40} required placeholder="Avatars" />
          </form>
        </Modal>
      )}
    </div>
  );
}
