import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  UserPen,
  Eye,
  Heart,
  MousePointerClick,
  Music,
  BadgeCheck,
  MapPin,
  CalendarDays,
  MoreHorizontal,
  Link2,
  Copy,
  Check,
  Activity,
  ArrowUpRight,
  Sparkles,
  Award,
  LayoutGrid,
  Send,
  Globe,
  Radio,
} from "lucide-react";
import { Avatar } from "../components/Avatar";
import { Modal } from "../components/Modal";
import { MusicPlayer } from "../components/MusicPlayer";
import { PlatformIcon, BadgeIcon } from "../components/Icons";
import { useApi } from "../lib/useApi";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";
import { nf, joined, timeAgo, activityText } from "../lib/format";

export default function Dashboard() {
  const { user, refresh } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const profile = useApi<any>("/profile/me");
  const analytics = useApi<any>("/analytics?range=30");
  const activity = useApi<any>("/profile/activity");
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const p = profile.data?.profile;
  const totals = analytics.data?.totals;

  async function togglePublish(next: boolean) {
    setBusy(true);
    try {
      await api("/profile/publish", { method: "POST", body: { published: next } });
      push("success", next ? "Profile published" : "Profile unpublished");
      await profile.reload();
      await refresh();
    } catch (err: any) {
      push("error", err.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    const url = `${window.location.origin}/u/${p?.username || user?.username}`;
    try {
      await navigator.clipboard.writeText(url);
      push("success", "Profile link copied");
    } catch {
      push("error", "Could not copy link");
    }
  }

  if (profile.loading || !p) {
    return (
      <div className="stack">
        <div className="skeleton" style={{ height: 260 }} />
        <div className="stat-grid">
          {[0, 1, 2, 3].map((i) => <div className="skeleton" key={i} style={{ height: 90 }} />)}
        </div>
      </div>
    );
  }

  const verified = p.badges.some((b: any) => b.slug === "verified" || b.slug === "owner");
  const equipped = p.badges.filter((b: any) => b.equipped);

  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="card glow profile-hero">
        <div className="banner" style={{ backgroundImage: p.bannerUrl ? `url(${p.bannerUrl})` : "linear-gradient(135deg,#2a1d3f,#141020)" }} />
        <div className="hero-body">
          <div className="hero-top">
            <Avatar src={p.avatarUrl} name={p.displayName} size="xl" decoration={p.decoration} />
            <div className="hero-info">
              <div className="display-name">
                {p.displayName}
                {verified && <BadgeCheck size={20} style={{ color: "#22d3ee" }} />}
                <span className={`chip ${p.published ? "green" : "amber"}`} style={{ marginLeft: 4 }}>
                  {p.published ? "Published" : "Draft"}
                </span>
              </div>
              <div className="handle">@{p.username}</div>
              <div className="badge-row">
                {equipped.map((b: any) => (
                  <span className="badge-pill" key={b.id} style={{ color: b.color, borderColor: `${b.color}55` }}>
                    <BadgeCheck size={12} /> {b.name}
                  </span>
                ))}
              </div>
            </div>
            <div className="hero-actions">
              <Link className="btn btn-primary" to="/dashboard/editor">
                <UserPen size={16} /> Edit Profile
              </Link>
              <Link className="btn btn-ghost" to="/dashboard/editor" title="Edit Profile">
                <UserPen size={16} />
              </Link>
              <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="More actions">
                <MoreHorizontal size={18} />
              </button>
            </div>
          </div>

          <p className="small muted" style={{ marginTop: 12, maxWidth: 620 }}>{p.bio || "Add a description in the Profile Editor."}</p>
          <div className="row small muted" style={{ marginTop: 8, gap: 16 }}>
            {p.location && <span className="row" style={{ gap: 5 }}><MapPin size={13} /> {p.location}</span>}
            <span className="row" style={{ gap: 5 }}><CalendarDays size={13} /> Joined {joined(p.createdAt)}</span>
            {p.profile?.tagline && <span>{p.profile.tagline}</span>}
          </div>

          <div className="profile-stats">
            <div><div className="n">{nf(p.views)}</div><div className="l">Profile Views</div></div>
            <div><div className="n">{nf(p.likes)}</div><div className="l">Likes</div></div>
            <div><div className="n">{nf(totals?.visitors || 0)}</div><div className="l">Visitors (30d)</div></div>
            <div><div className="n">{nf(p.badges.length)}</div><div className="l">Badges</div></div>
          </div>

          <div className="row" style={{ marginTop: 18 }}>
            <a className="view-profile-btn" href={`/u/${p.username}`} target="_blank" rel="noreferrer">
              View Profile <ExternalLink size={18} />
            </a>
            <button className="btn btn-ghost btn-lg" onClick={copyLink}>
              <Link2 size={16} /> Copy Profile Link
            </button>
          </div>
        </div>
      </section>

      <section className="stat-grid">
        <div className="stat">
          <div className="stat-label">Views (30d)</div>
          <div className="stat-value">{nf(totals?.views || 0)}</div>
          <div className="stat-sub">Real page loads</div>
          <div className="stat-icon"><Eye /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Likes (30d)</div>
          <div className="stat-value">{nf(totals?.likes || 0)}</div>
          <div className="stat-sub">Visitor likes</div>
          <div className="stat-icon"><Heart /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Link Clicks</div>
          <div className="stat-value">{nf(totals?.linkClicks || 0)}</div>
          <div className="stat-sub">Social + widget clicks</div>
          <div className="stat-icon"><MousePointerClick /></div>
        </div>
        <div className="stat">
          <div className="stat-label">Music Plays</div>
          <div className="stat-value">{nf(totals?.musicPlays || 0)}</div>
          <div className="stat-sub">Player interactions</div>
          <div className="stat-icon"><Music /></div>
        </div>
      </section>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.15fr) minmax(0,0.85fr)" }}>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div className="card-title"><Radio size={16} /> Now Playing</div>
              <Link className="tiny" style={{ color: "#c084fc" }} to="/dashboard/music">Manage music</Link>
            </div>
            <div className="card-body">
              {p.tracks.length ? <MusicPlayer tracks={p.tracks} compact /> : (
                <div className="empty">
                  <Music />
                  <strong>No tracks yet</strong>
                  <span>Upload a song to show the player on your public profile.</span>
                  <Link className="btn btn-primary btn-sm" to="/dashboard/music">Upload music</Link>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title"><Activity size={16} /> Recent Activity</div>
              <Link className="tiny" style={{ color: "#c084fc" }} to="/dashboard/analytics">Analytics</Link>
            </div>
            <div className="card-body">
              {activity.data?.activity?.length ? (
                <div className="activity-list">
                  {activity.data.activity.map((a: any, i: number) => (
                    <div className="activity-item" key={i}>
                      <span className="ai"><Activity size={14} /></span>
                      <div style={{ flex: 1 }}>
                        <div>{activityText(a.type, a.ref)}</div>
                        <time>{timeAgo(a.created_at)} · {a.device || "unknown device"}</time>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <Activity />
                  <strong>No activity yet</strong>
                  <span>Views, likes and clicks will appear here as visitors interact.</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div className="card-title"><Globe size={16} /> Quick Links</div>
              <Link className="tiny" style={{ color: "#c084fc" }} to="/dashboard/editor">Edit</Link>
            </div>
            <div className="card-body">
              {p.socials.length ? (
                <div className="quick-links">
                  {p.socials.map((s: any) => (
                    <a className="quick-link" key={s.id} href={s.url} target="_blank" rel="noreferrer" title={s.platform}>
                      <PlatformIcon platform={s.platform} />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="small muted">Add social links in the Profile Editor.</p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title"><Award size={16} /> Badges</div>
              <Link className="tiny" style={{ color: "#c084fc" }} to="/dashboard/badges">Collection</Link>
            </div>
            <div className="card-body">
              {p.badges.length ? (
                <div className="grid" style={{ gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 10 }}>
                  {p.badges.slice(0, 8).map((b: any) => (
                    <div key={b.id} style={{ display: "flex", justifyContent: "center" }} title={b.name}>
                      <BadgeIcon name={b.icon} color={b.color} size={38} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="small muted">No badges yet.</p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title"><LayoutGrid size={16} /> Widgets</div>
              <Link className="tiny" style={{ color: "#c084fc" }} to="/dashboard/widgets">Manage</Link>
            </div>
            <div className="card-body">
              {p.widgets.length ? (
                <div className="stack" style={{ gap: 8 }}>
                  {p.widgets.map((w: any) => (
                    <div className="row between" key={w.id}>
                      <span className="small">{w.title}</span>
                      <span className={`chip ${w.visible ? "green" : "plain"}`} style={{ cursor: "default" }}>{w.visible ? "visible" : "hidden"}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="small muted">Add widgets to enrich your profile.</p>
              )}
            </div>
          </div>

          <div className="card" style={{ background: "linear-gradient(150deg, rgba(157,78,221,0.18), rgba(34,211,238,0.05))" }}>
            <div className="card-body stack" style={{ gap: 8 }}>
              <div className="card-title"><Sparkles size={16} /> {p.published ? "Your profile is live" : "Publish your profile"}</div>
              <p className="small muted">
                {p.published
                  ? "Anyone with your link can view your page without signing in."
                  : "Publish to make /u/" + p.username + " visible to everyone."}
              </p>
              {p.published ? (
                <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => togglePublish(false)}>Unpublish</button>
              ) : (
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => togglePublish(true)}>Publish now <Send size={14} /></button>
              )}
            </div>
          </div>
        </div>
      </div>

      {menuOpen && (
        <Modal title="Profile actions" onClose={() => setMenuOpen(false)}>
          <div className="stack">
            <button className="nav-item" style={{ border: 0, background: "transparent" }} onClick={() => { setMenuOpen(false); copyLink(); }}>
              <Copy size={16} /> Copy profile link
            </button>
            <button className="nav-item" style={{ border: 0, background: "transparent" }} onClick={() => { setMenuOpen(false); navigate("/dashboard/editor"); }}>
              <UserPen size={16} /> Edit profile
            </button>
            <button className="nav-item" style={{ border: 0, background: "transparent" }} onClick={() => { setMenuOpen(false); togglePublish(!p.published); }}>
              {p.published ? <><Check size={16} /> Unpublish profile</> : <><Send size={16} /> Publish profile</>}
            </button>
            <a className="nav-item" href={`/u/${p.username}`} target="_blank" rel="noreferrer">
              <ArrowUpRight size={16} /> Open public profile
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
}
