import { useState } from "react";
import { Search, Sparkles, Check, X } from "lucide-react";
import { Avatar } from "../components/Avatar";
import { useApi } from "../lib/useApi";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";
import { useAuth } from "../lib/auth";

export default function Decorations() {
  const { push } = useToast();
  const { refresh } = useAuth();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const list = useApi<any>(`/decorations?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}`, [q, category]);
  const profile = useApi<any>("/profile/me");
  const [busy, setBusy] = useState<string | null>(null);

  const equipped = profile.data?.profile?.decorationSlug || null;

  async function apply(slug: string | null) {
    setBusy(slug || "remove");
    try {
      if (slug) await api("/decorations/equip", { method: "POST", body: { slug } });
      else await api("/decorations/equip", { method: "DELETE" });
      await profile.reload();
      await refresh();
      push("success", slug ? "Decoration applied" : "Decoration removed");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Avatar Decorations</h1>
          <div className="sub">Frames, effects, animated rings and seasonal decorations — all free.</div>
        </div>
        <div className="row">
          {equipped && <span className="chip green" style={{ cursor: "default" }}><Check size={12} /> Equipped</span>}
          <button className="btn btn-ghost" onClick={() => apply(null)} disabled={!equipped}>
            <X size={15} /> Remove decoration
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-body stack">
          <div className="row">
            <div className="search" style={{ flex: 1, maxWidth: 340, display: "flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.035)", border: "1px solid var(--line-soft)", borderRadius: 99, padding: "8px 14px" }}>
              <Search size={15} className="muted" />
              <input
                style={{ border: 0, background: "transparent", outline: "none", color: "var(--text)", width: "100%", fontSize: 13 }}
                placeholder="Search decorations…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>
          <div className="row">
            <button className={`chip ${category === "all" ? "active" : ""}`} onClick={() => setCategory("all")}>All</button>
            {(list.data?.categories || []).map((c: string) => (
              <button key={c} className={`chip ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {list.loading ? (
        <div className="catalog-grid">
          {[0, 1, 2, 3, 4, 5].map((i) => <div className="skeleton" key={i} style={{ height: 190 }} />)}
        </div>
      ) : list.data?.decorations?.length ? (
        <div className="catalog-grid">
          {list.data.decorations.map((d: any) => (
            <div className={`catalog-item ${equipped === d.slug ? "equipped" : ""}`} key={d.slug}>
              <Avatar
                src={profile.data?.profile?.avatarUrl}
                name={profile.data?.profile?.displayName || "You"}
                size="lg"
                decoration={d}
              />
              <div>
                <div className="cname">{d.name}</div>
                <div className="ccat">{d.category}</div>
              </div>
              <div className="actions">
                {equipped === d.slug ? (
                  <button className="btn btn-ghost btn-sm" onClick={() => apply(null)} disabled={busy !== null}>
                    <X size={13} /> Unequip
                  </button>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => apply(d.slug)} disabled={busy !== null}>
                    <Sparkles size={13} /> Apply
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <Sparkles />
          <strong>No decorations match your search</strong>
          <span>Try another keyword or category.</span>
        </div>
      )}
    </div>
  );
}
