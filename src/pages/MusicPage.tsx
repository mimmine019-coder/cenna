import { useRef, useState } from "react";
import { Music, Plus, Trash2, Pencil, ArrowUp, ArrowDown, UploadCloud, Play } from "lucide-react";
import { MusicPlayer } from "../components/MusicPlayer";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { api, postForm } from "../lib/api";
import { useToast } from "../components/Toast";

const EMPTY_FORM = { title: "", artist: "", lyrics: "" };

export default function MusicPage() {
  const { push } = useToast();
  const tracks = useApi<any>("/music");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [audio, setAudio] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const audioRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const list = tracks.data?.tracks || [];

  function reset() {
    setForm(EMPTY_FORM);
    setAudio(null);
    setCover(null);
    setEditing(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await api(`/music/${editing.id}`, { method: "PUT", body: form });
        push("success", "Track updated");
      } else {
        if (!audio) throw new Error("Choose an audio file first");
        const fd = new FormData();
        fd.append("title", form.title);
        fd.append("artist", form.artist);
        fd.append("lyrics", form.lyrics);
        fd.append("audio", audio);
        if (cover) fd.append("cover", cover);
        await postForm("/music", fd);
        push("success", "Track uploaded");
      }
      await tracks.reload();
      setOpen(false);
      reset();
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await api(`/music/${confirmDelete.id}`, { method: "DELETE" });
      await tracks.reload();
      push("success", "Track deleted");
      setConfirmDelete(null);
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, dir: -1 | 1) {
    const next = [...list];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    try {
      await api("/music/reorder", { method: "POST", body: { ids: next.map((t: any) => t.id) } });
      await tracks.reload();
    } catch (err: any) {
      push("error", err.message);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Music Player</h1>
          <div className="sub">Upload real audio files with artwork, lyrics and playlists.</div>
        </div>
        <button className="btn btn-primary" onClick={() => { reset(); setOpen(true); }}>
          <Plus size={15} /> Upload music
        </button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}>
        <div className="card glow">
          <div className="card-head">
            <div className="card-title"><Play size={16} /> Player</div>
            <span className="tiny muted">{list.length} track(s)</span>
          </div>
          <div className="card-body">
            <MusicPlayer tracks={list} />
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title"><Music size={16} /> Library</div>
          </div>
          <div className="card-body">
            {tracks.loading ? (
              <div className="stack">{[0, 1, 2].map((i) => <div className="skeleton" key={i} style={{ height: 54 }} />)}</div>
            ) : list.length === 0 ? (
              <div className="empty">
                <Music />
                <strong>No tracks yet</strong>
                <span>Upload an MP3, WAV, OGG or M4A file to start your playlist.</span>
              </div>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {list.map((t: any, i: number) => (
                  <div key={t.id} className="row between" style={{ padding: 8, borderRadius: 11, background: "rgba(255,255,255,0.03)", border: "1px solid var(--line-soft)" }}>
                    <div className="row" style={{ gap: 10, minWidth: 0 }}>
                      {t.cover_url ? (
                        <img src={t.cover_url} alt="" style={{ width: 42, height: 42, borderRadius: 9, objectFit: "cover" }} />
                      ) : (
                        <span className="quick-link" style={{ width: 42, height: 42 }}><Music size={16} /></span>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="small" style={{ fontWeight: 600 }}>{t.title}</div>
                        <div className="tiny muted">{t.artist || "Unknown artist"} · {t.plays} plays</div>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 3 }}>
                      <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
                      <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
                      <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => { setEditing(t); setForm({ title: t.title, artist: t.artist, lyrics: t.lyrics || "" }); setOpen(true); }} aria-label="Edit"><Pencil size={13} /></button>
                      <button className="icon-btn" style={{ width: 28, height: 28, color: "#fca5a5" }} onClick={() => setConfirmDelete(t)} aria-label="Delete"><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {open && (
        <Modal
          title={editing ? "Edit track" : "Upload music"}
          onClose={() => { setOpen(false); reset(); }}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => { setOpen(false); reset(); }}>Cancel</button>
              <button className="btn btn-primary" onClick={submit} disabled={busy}>
                {busy ? <span className="spinner" /> : <UploadCloud size={15} />} {editing ? "Save track" : "Upload track"}
              </button>
            </>
          }
        >
          <form className="stack" onSubmit={submit}>
            <div className="form-grid">
              <div className="field">
                <label className="label">Song title</label>
                <input className="input" required maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="field">
                <label className="label">Artist</label>
                <input className="input" maxLength={80} value={form.artist} onChange={(e) => setForm({ ...form, artist: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label className="label">Lyrics</label>
              <textarea className="textarea" maxLength={4000} value={form.lyrics} onChange={(e) => setForm({ ...form, lyrics: e.target.value })} placeholder="One line per lyric line" />
            </div>
            {!editing && (
              <div className="form-grid">
                <div className="field">
                  <label className="label">Audio file (required)</label>
                  <button type="button" className="btn btn-ghost" onClick={() => audioRef.current?.click()}>
                    <UploadCloud size={14} /> {audio ? audio.name : "Choose audio"}
                  </button>
                  <input ref={audioRef} type="file" accept="audio/*" hidden onChange={(e) => setAudio(e.target.files?.[0] || null)} />
                  <span className="hint">MP3, WAV, OGG, M4A or WEBM · up to 30 MB</span>
                </div>
                <div className="field">
                  <label className="label">Album artwork</label>
                  <button type="button" className="btn btn-ghost" onClick={() => coverRef.current?.click()}>
                    <UploadCloud size={14} /> {cover ? cover.name : "Choose cover"}
                  </button>
                  <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => setCover(e.target.files?.[0] || null)} />
                  <span className="hint">JPG, PNG, WEBP or GIF</span>
                </div>
              </div>
            )}
          </form>
        </Modal>
      )}

      {confirmDelete && (
        <Modal
          title="Delete track"
          onClose={() => setConfirmDelete(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={remove} disabled={busy}>Delete permanently</button>
            </>
          }
        >
          <p className="small">Delete “{confirmDelete.title}” and its uploaded files? This cannot be undone.</p>
        </Modal>
      )}
    </div>
  );
}
