import { useState } from "react";
import { Award, Check, Lock, Search, X } from "lucide-react";
import { BadgeIcon } from "../components/Icons";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";

export default function Badges() {
  const { push } = useToast();
  const all = useApi<any>("/badges");
  const mine = useApi<any>("/badges/mine");
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const ownedIds = new Set((mine.data?.badges || []).map((b: any) => b.id));
  const equippedCount = (mine.data?.badges || []).filter((b: any) => b.equipped).length;

  async function equip(badge: any, next: boolean) {
    setBusy(true);
    try {
      await api(`/badges/${badge.id}/equip`, { method: "POST", body: { equipped: next } });
      await mine.reload();
      push("success", next ? `${badge.name} equipped` : `${badge.name} unequipped`);
      setSelected(null);
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  const source = tab === "all" ? all.data?.badges || [] : mine.data?.badges || [];
  const filtered = source.filter((b: any) => !q || b.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <h1>Badge Collection</h1>
          <div className="sub">Badges are awarded by the CENNA team and admins. Display up to 6 on your profile.</div>
        </div>
        <span className="chip plain" style={{ cursor: "default" }}>{equippedCount}/6 equipped</span>
      </div>

      <div className="card">
        <div className="card-body row" style={{ gap: 12 }}>
          <div className="row">
            <button className={`chip ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>Badge gallery</button>
            <button className={`chip ${tab === "mine" ? "active" : ""}`} onClick={() => setTab("mine")}>My collection ({ownedIds.size})</button>
          </div>
          <div className="search" style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.035)", border: "1px solid var(--line-soft)", borderRadius: 99, padding: "7px 13px", minWidth: 220 }}>
            <Search size={14} className="muted" />
            <input
              style={{ border: 0, background: "transparent", outline: "none", color: "var(--text)", width: "100%", fontSize: 12.5 }}
              placeholder="Search badges…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      </div>

      {filtered.length ? (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))" }}>
          {filtered.map((b: any) => {
            const owned = ownedIds.has(b.id);
            const equipped = b.equipped;
            return (
              <button key={b.id} className={`badge-tile ${equipped ? "equipped" : ""}`} onClick={() => setSelected({ ...b, owned })}>
                <BadgeIcon name={b.icon} color={b.color} />
                <span className="bn">{b.name}</span>
                <span className="bd">{owned ? (equipped ? "Equipped" : "Owned") : "Locked"}</span>
                {!owned && <Lock size={11} style={{ color: "var(--muted-2)" }} />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <Award />
          <strong>{tab === "mine" ? "You have no badges yet" : "No badges found"}</strong>
          <span>{tab === "mine" ? "Badges are granted by admins and events." : "Try a different search."}</span>
        </div>
      )}

      {selected && (
        <Modal
          title={selected.name}
          onClose={() => setSelected(null)}
          footer={
            selected.owned ? (
              selected.equipped ? (
                <button className="btn btn-ghost" disabled={busy} onClick={() => equip(selected, false)}><X size={15} /> Unequip</button>
              ) : (
                <button className="btn btn-primary" disabled={busy} onClick={() => equip(selected, true)}><Check size={15} /> Equip badge</button>
              )
            ) : (
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
            )
          }
        >
          <div className="row" style={{ gap: 14, marginBottom: 12 }}>
            <BadgeIcon name={selected.icon} color={selected.color} size={54} />
            <div>
              <div style={{ fontWeight: 700 }}>{selected.name}</div>
              <div className="tiny muted">{selected.slug}</div>
            </div>
          </div>
          <p className="small muted">{selected.description || "No description."}</p>
          {!selected.owned && (
            <p className="hint" style={{ marginTop: 10 }}>
              This badge is not in your collection yet. Admins grant badges from the admin dashboard.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
