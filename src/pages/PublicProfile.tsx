import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BadgeCheck,
  MapPin,
  CalendarDays,
  Eye,
  Heart,
  ExternalLink,
  Link2,
  Flag,
  UserPen,
  ShieldCheck,
  Music,
  Award,
  ArrowRight,
} from "lucide-react";
import { Avatar } from "../components/Avatar";
import { Logo } from "../components/Logo";
import { MusicPlayer } from "../components/MusicPlayer";
import { WidgetCard } from "../components/WidgetCard";
import { PlatformIcon } from "../components/Icons";
import { Modal } from "../components/Modal";
import { useApi } from "../lib/useApi";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";
import { nf, joined, PLATFORM_LABELS } from "../lib/format";

const CARD_STYLES: Record<string, React.CSSProperties> = {
  glass: { background: "var(--panel)", backdropFilter: "blur(18px)" },
  soft: { background: "rgba(255,255,255,0.055)" },
  flat: { background: "#12101a" },
  outline: { background: "transparent" },
};

export default function PublicProfile() {
  const { username = "" } = useParams();
  const { user } = useAuth();
  const { push } = useToast();
  const profile = useApi<any>(`/profile/u/${encodeURIComponent(username)}`);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [enterOpen, setEnterOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const audioCtx = useRef<AudioContext | null>(null);

  const p = profile.data?.profile;
  const isOwner = profile.data?.isOwner;
  const enterKey = `cenna_enter_${username}`;

  useEffect(() => {
    if (!profile.data) return;
    setLiked(!!profile.data.liked);
    setLikes(profile.data.profile?.likes || 0);
    if (profile.data.profile?.profile?.enterScreen && !isOwner && !sessionStorage.getItem(enterKey)) {
      setEnterOpen(true);
    }
  }, [profile.data, isOwner, enterKey]);

  const accent = p?.profile?.accent || "#9D4EDD";
  const bg = p?.profile?.background || "aurora";
  const font = p?.profile?.font === "Space Grotesk" ? '"Space Grotesk", sans-serif' : undefined;

  const shownBadges = useMemo(() => {
    if (!p) return [];
    const equipped = (p.badges || []).filter((b: any) => b.equipped);
    return equipped.length ? equipped : p.badges || [];
  }, [p]);

  function playClick() {
    if (!p?.profile?.clickSound) return;
    try {
      const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
      audioCtx.current = audioCtx.current || new Ctx();
      const ctx = audioCtx.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.13);
    } catch {
      /* sound is optional */
    }
  }

  function track(type: string, ref: string) {
    api(`/profile/u/${encodeURIComponent(username)}/event`, { method: "POST", body: { type, ref } }).catch(() => {});
  }

  async function toggleLike() {
    playClick();
    try {
      const data = await api<{ liked: boolean; likes: number }>(`/profile/u/${encodeURIComponent(username)}/like`, { method: "POST" });
      setLiked(data.liked);
      setLikes(data.likes);
    } catch (err: any) {
      push("error", err.message);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      push("success", "Profile link copied");
    } catch {
      push("error", "Could not copy link");
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!p) return;
    setBusy(true);
    try {
      await api("/reports", { method: "POST", body: { targetType: "profile", targetId: p.id, reason } });
      setReportOpen(false);
      setReason("");
      push("success", "Report sent to the moderators");
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  if (profile.loading) {
    return (
      <div className="public-page">
        <div className="public-wrap stack">
          <div className="skeleton" style={{ height: 320, borderRadius: 26 }} />
          <div className="skeleton" style={{ height: 180, borderRadius: 18 }} />
        </div>
      </div>
    );
  }

  if (profile.error || !p) {
    return (
      <div className="auth-page">
        <div className="card auth-card" style={{ textAlign: "center" }}>
          <Logo />
          <h1 className="auth-title">Profile not found</h1>
          <p className="auth-sub">{profile.error || "This profile does not exist or is not published yet."}</p>
          <Link className="btn btn-primary btn-block" to="/">Back to CENNA PROFILE</Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`public-page ${p.profile?.animation === "none" ? "" : `anim-${p.profile?.animation || "fade"}`}`}
      style={{ cursor: p.profile?.cursor || "default", fontFamily: font }}
      onClick={playClick}
    >
      <div className={`public-bg ${bg === "grid" ? "bg-grid" : bg === "stars" ? "bg-stars" : bg === "none" ? "" : "bg-aurora"}`} />

      <div className="public-wrap">
        <header className="public-topbar">
          <Logo />
          <div className="right">
            <button className="icon-btn" onClick={copyLink} title="Copy profile link"><Link2 size={16} /></button>
            {isOwner ? (
              <>
                <Link className="btn btn-ghost btn-sm" to="/dashboard"><ShieldCheck size={14} /> Dashboard</Link>
                <Link className="btn btn-primary btn-sm" to="/dashboard/editor"><UserPen size={14} /> Edit Profile</Link>
              </>
            ) : (
              <>
                {!user && <Link className="btn btn-ghost btn-sm" to="/register">Create your profile</Link>}
                <button className="icon-btn" onClick={() => setReportOpen(true)} title="Report profile"><Flag size={15} /></button>
              </>
            )}
          </div>
        </header>

        <section
          className="public-hero"
          style={{
            ...CARD_STYLES[p.profile?.cardStyle || "glass"],
            borderColor: `${accent}55`,
            boxShadow: p.profile?.glow ? `0 0 0 1px ${accent}33, 0 40px 90px -50px ${accent}` : undefined,
          }}
        >
          <div
            className="public-banner"
            style={{
              backgroundImage: p.bannerUrl ? `url(${p.bannerUrl})` : `linear-gradient(135deg, ${accent}66, #141020)`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div className="public-body">
            <div className="public-head">
              <Avatar src={p.avatarUrl} name={p.displayName} size="xl" decoration={p.decoration} />
              <div className="public-identity">
                <div className="public-name">
                  {p.displayName}
                  {p.badges.some((b: any) => ["verified", "owner"].includes(b.slug)) && (
                    <BadgeCheck size={22} style={{ color: "#22d3ee" }} />
                  )}
                </div>
                <div className="public-handle">@{p.username}</div>
                {shownBadges.length > 0 && (
                  <div className="badge-row">
                    {shownBadges.map((b: any) => (
                      <span className="badge-pill" key={b.id} style={{ color: b.color, borderColor: `${b.color}55` }}>
                        <BadgeCheck size={12} /> {b.name}
                      </span>
                    ))}
                  </div>
                )}
                {p.profile?.tagline && <div className="small" style={{ color: accent, marginTop: 8 }}>{p.profile.tagline}</div>}
                <p className="public-bio">{p.bio || "No description yet."}</p>
                <div className="public-meta-row">
                  {p.location && <span><MapPin size={13} /> {p.location}</span>}
                  <span><CalendarDays size={13} /> Joined {joined(p.createdAt)}</span>
                  <span><Eye size={13} /> {nf(p.views)} views</span>
                </div>
              </div>
              <div className="public-actions">
                <button className={`like-btn ${liked ? "liked" : ""}`} onClick={toggleLike}>
                  <Heart size={16} fill={liked ? "#fff" : "none"} /> {nf(likes)}
                </button>
              </div>
            </div>

            {p.socials.length > 0 && (
              <div className="social-row">
                {p.socials.map((s: any) => (
                  <a
                    key={s.id}
                    className="social-btn"
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    title={PLATFORM_LABELS[s.platform] || s.platform}
                    onClick={() => track("link_click", s.platform)}
                  >
                    <PlatformIcon platform={s.platform} />
                  </a>
                ))}
              </div>
            )}

            <div className="public-stats">
              <div><div className="n">{nf(p.views)}</div><div className="l">Profile Views</div></div>
              <div><div className="n">{nf(likes)}</div><div className="l">Likes</div></div>
              <div><div className="n">{nf(p.badges.length)}</div><div className="l">Badges</div></div>
              <div><div className="n">{nf(p.widgets.filter((w: any) => w.visible).length)}</div><div className="l">Widgets</div></div>
            </div>
          </div>
        </section>

        <div className="public-grid">
          <div className="stack" style={{ gap: 16 }}>
            {p.tracks.length > 0 && (
              <div className="card">
                <div className="card-head">
                  <div className="card-title"><Music size={16} /> Music</div>
                  <span className="tiny muted">{p.tracks.length} track(s)</span>
                </div>
                <div className="card-body">
                  <MusicPlayer tracks={p.tracks} onPlay={(t) => track("music_play", t.title)} />
                </div>
              </div>
            )}

            {p.widgets.filter((w: any) => w.visible).length > 0 && (
              <div className="public-widgets">
                {p.widgets.filter((w: any) => w.visible).map((w: any) => (
                  <WidgetCard key={w.id} widget={w} onInteract={(widget) => track("widget_click", widget.title)} />
                ))}
              </div>
            )}

            {p.tracks.length === 0 && p.widgets.filter((w: any) => w.visible).length === 0 && (
              <div className="empty">
                <Music />
                <strong>Nothing here yet</strong>
                <span>This profile has no music or widgets configured.</span>
              </div>
            )}
          </div>

          <aside className="public-aside">
            <div className="card">
              <div className="card-head"><div className="card-title"><Award size={16} /> Badges</div></div>
              <div className="card-body">
                {p.badges.length ? (
                  <div className="stack" style={{ gap: 8 }}>
                    {p.badges.map((b: any) => (
                      <div className="row" key={b.id} style={{ gap: 9 }}>
                        <span className="badge-icon" style={{ width: 30, height: 30, background: `${b.color}1f`, borderColor: `${b.color}55`, color: b.color, borderRadius: 9 }}>
                          <BadgeCheck size={14} />
                        </span>
                        <div>
                          <div className="small" style={{ fontWeight: 600 }}>{b.name}</div>
                          <div className="tiny muted">{b.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="small muted">No badges yet.</p>}
              </div>
            </div>

            <div className="card">
              <div className="card-head"><div className="card-title"><Link2 size={16} /> Links</div></div>
              <div className="card-body stack" style={{ gap: 6 }}>
                {p.socials.length ? p.socials.map((s: any) => (
                  <a
                    key={s.id}
                    className="row between small"
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ padding: "6px 8px", borderRadius: 8, background: "rgba(255,255,255,0.03)" }}
                    onClick={() => track("link_click", s.platform)}
                  >
                    <span className="row" style={{ gap: 7 }}><PlatformIcon platform={s.platform} size={14} /> {PLATFORM_LABELS[s.platform] || s.platform}</span>
                    <ExternalLink size={12} className="muted" />
                  </a>
                )) : <p className="small muted">No social links.</p>}
              </div>
            </div>

            {!isOwner && (
              <div className="card" style={{ background: "linear-gradient(150deg, rgba(157,78,221,0.18), rgba(34,211,238,0.05))" }}>
                <div className="card-body stack" style={{ gap: 8 }}>
                  <div className="card-title">Want a page like this?</div>
                  <p className="small muted">CENNA PROFILE is free — decorations, badges, music, widgets and analytics.</p>
                  <Link className="btn btn-primary btn-sm" to={user ? "/dashboard" : "/register"}>
                    {user ? "Open dashboard" : "Create your profile"} <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </aside>
        </div>

        <footer className="public-footer">
          <span>© {new Date().getFullYear()} CENNA PROFILE. All rights reserved.</span>
          <span>Customize • Connect • Share · 100% Free</span>
        </footer>
      </div>

      {enterOpen && (
        <div
          className="overlay"
          style={{ zIndex: 300, cursor: "pointer" }}
          onClick={() => {
            sessionStorage.setItem(enterKey, "1");
            setEnterOpen(false);
            playClick();
          }}
        >
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <Avatar src={p.avatarUrl} name={p.displayName} size="xl" decoration={p.decoration} />
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 30 }}>{p.displayName}</h2>
            <p className="muted">Click anywhere to enter</p>
            <span className="view-profile-btn">Enter profile <ArrowRight size={17} /></span>
          </div>
        </div>
      )}

      {reportOpen && (
        <Modal
          title="Report this profile"
          onClose={() => setReportOpen(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={submitReport} disabled={busy || reason.trim().length < 5}>Send report</button>
            </>
          }
        >
          <form className="field" onSubmit={submitReport}>
            <label className="label">What is wrong with this profile?</label>
            <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} minLength={5} required placeholder="Describe the problem…" />
            <span className="hint">Reports are reviewed by admins in the dashboard.</span>
          </form>
        </Modal>
      )}
    </div>
  );
}
