import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Music,
  Sparkles,
  Award,
  Image as ImageIcon,
  LayoutGrid,
  BarChart3,
  FileStack,
  FolderOpen,
  Smartphone,
  Globe,
  Check,
  Star,
  MapPin,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { Avatar } from "../components/Avatar";
import { useAuth } from "../lib/auth";
import { useApi } from "../lib/useApi";
import { nf } from "../lib/format";

const FEATURES = [
  { icon: Globe, title: "Public Profile", text: "A real page at /u/username with banner, badges, socials and widgets." },
  { icon: Music, title: "Music Player", text: "Upload tracks and artwork, build playlists, show lyrics and a visualizer." },
  { icon: Sparkles, title: "Avatar Decorations", text: "Animated frames, glows and seasonal rings. All free to equip." },
  { icon: Award, title: "Badge Collection", text: "Verified, Developer, Creator and event badges shown on your profile." },
  { icon: ImageIcon, title: "Banner Library", text: "Pick from the library or upload and crop your own banner." },
  { icon: LayoutGrid, title: "Profile Widgets", text: "Discord, Spotify, Roblox, YouTube, GitHub, text and image widgets." },
  { icon: BarChart3, title: "Real Analytics", text: "Views, unique visitors, likes, clicks and plays from actual events." },
  { icon: FileStack, title: "Templates", text: "Save your look as a template, share it publicly and apply others." },
  { icon: FolderOpen, title: "Image Host", text: "Upload images, organise folders, copy links and download files." },
  { icon: Smartphone, title: "Mobile Responsive", text: "Every page works on phone, tablet and desktop out of the box." },
];

export default function Landing() {
  const { user } = useAuth();
  const site = useApi<any>("/site");
  const demo = useApi<any>("/profile/u/cenna");

  const counts = site.data?.counts || { users: 0, profiles: 0, decorations: 0, badges: 0, banners: 0 };
  const p = demo.data?.profile;

  return (
    <div className="landing">
      <nav className="landing-nav">
        <Logo />
        <div className="links">
          <a href="#features">Features</a>
          <a href="#profile">Profile</a>
          <a href="#free">100% Free</a>
        </div>
        <div className="row" style={{ marginLeft: "auto", gap: 8 }}>
          {user ? (
            <Link className="btn btn-primary" to="/dashboard">Open dashboard <ArrowRight size={15} /></Link>
          ) : (
            <>
              <Link className="btn btn-ghost" to="/login">Sign in</Link>
              <Link className="btn btn-primary" to="/register">Get started</Link>
            </>
          )}
        </div>
      </nav>

      <section className="hero">
        <div>
          <span className="hero-badge"><Star size={12} /> 100% FREE FOREVER — NO PREMIUM LOCKS</span>
          <h1 className="hero-title">
            Your profile.<br />
            Your vibe.<br />
            <span className="grad">Your CENNA.</span>
          </h1>
          <p className="hero-sub">
            Build a personal profile page with animated avatar decorations, badges, banners, a real music player,
            widgets, templates and analytics. Every feature is free for everyone.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to={user ? "/dashboard" : "/register"}>
              {user ? "Open dashboard" : "Create your profile"} <ArrowRight size={17} />
            </Link>
            {p && (
              <a className="btn btn-ghost btn-lg" href={`/u/${p.username}`}>
                View a live profile
              </a>
            )}
          </div>
          <div className="hero-stats">
            <div><div className="n">{nf(counts.profiles)}</div><div className="l">Published profiles</div></div>
            <div><div className="n">{nf(counts.users)}</div><div className="l">Members</div></div>
            <div><div className="n">{nf(counts.decorations)}</div><div className="l">Decorations</div></div>
            <div><div className="n">{nf(counts.banners)}</div><div className="l">Banners</div></div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-preview">
            <div className="banner" style={{ backgroundImage: `url(${p?.bannerUrl || "/uploads/library/banner-2.svg"})` }} />
            <div className="body">
              <div className="avatar-row">
                <Avatar src={p?.avatarUrl} name={p?.displayName || "Cenna"} size="lg" decoration={p?.decoration} />
                <div className="meta" style={{ flex: 1, paddingBottom: 6 }}>
                  <div className="name">{p?.displayName || "Cenna"} <BadgeCheck size={17} style={{ color: "#22d3ee" }} /></div>
                  <div className="handle">@{p?.username || "cenna"}</div>
                </div>
              </div>
              <p className="small muted" style={{ marginTop: 10 }}>{p?.bio || "Welcome to CENNA PROFILE ✨ Everything is free."}</p>
              <div className="badge-row">
                {(p?.badges || []).slice(0, 4).map((b: any) => (
                  <span className="badge-pill" key={b.id} style={{ color: b.color, borderColor: `${b.color}55` }}>
                    <BadgeCheck size={12} /> {b.name}
                  </span>
                ))}
              </div>
              <div className="mini-grid">
                <div className="mini-card"><b>{nf(p?.views || 0)}</b> Profile views</div>
                <div className="mini-card"><b>{nf(p?.likes || 0)}</b> Likes</div>
                <div className="mini-card"><b>{(p?.socials || []).length}</b> Social links</div>
                <div className="mini-card"><b>{(p?.widgets || []).length}</b> Widgets</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="feature-section" id="features">
        <h2>Everything a profile needs</h2>
        <p className="lead">Each area is a working feature backed by the database — not a mockup.</p>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature" key={f.title}>
              <div className="fi"><f.icon size={18} /></div>
              <h4>{f.title}</h4>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="feature-section" id="profile">
        <div className="card glow" style={{ padding: 26, display: "grid", gridTemplateColumns: "1fr auto", gap: 24, alignItems: "center" }}>
          <div>
            <span className="hero-badge"><Check size={12} /> LIVE PUBLIC PROFILE</span>
            <h2 style={{ marginTop: 12, fontFamily: "var(--font-display)", fontSize: 26 }}>Share one link with the world</h2>
            <p className="muted" style={{ marginTop: 6, fontSize: 13.5 }}>
              Publish your profile and get a clean URL like <span className="mono" style={{ color: "#c084fc" }}>/u/{p?.username || "username"}</span>.
              Visitors can view it without signing in, like it, play your music and open your social links.
            </p>
            <div className="row" style={{ marginTop: 16 }}>
              <Link className="btn btn-primary" to={user ? "/dashboard/editor" : "/register"}>Open the editor <ArrowRight size={15} /></Link>
              {p && <a className="btn btn-ghost" href={`/u/${p.username}`}>See it live</a>}
            </div>
          </div>
          <div style={{ minWidth: 220 }} className="stack">
            <div className="row"><MapPin size={14} className="muted" /><span className="small">{p?.location || "Vietnam"}</span></div>
            <div className="row"><Music size={14} className="muted" /><span className="small">{(p?.tracks || []).length} track(s) uploaded</span></div>
            <div className="row"><LayoutGrid size={14} className="muted" /><span className="small">{(p?.widgets || []).length} widgets live</span></div>
            <div className="row"><Award size={14} className="muted" /><span className="small">{(p?.badges || []).length} badges collected</span></div>
          </div>
        </div>
      </section>

      <section className="feature-section" id="free">
        <div className="card" style={{ padding: 30, textAlign: "center", background: "linear-gradient(140deg, rgba(157,78,221,0.18), rgba(34,211,238,0.06))" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>100% free. Every feature.</h2>
          <p className="muted" style={{ marginTop: 8, maxWidth: 560, marginLeft: "auto", marginRight: "auto", fontSize: 14 }}>
            No premium tier, no locked decorations, no paid widgets. Create an account and use everything.
          </p>
          <div className="row" style={{ justifyContent: "center", marginTop: 20 }}>
            <Link className="btn btn-primary btn-lg" to={user ? "/dashboard" : "/register"}>
              {user ? "Go to dashboard" : "Join CENNA PROFILE"} <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} CENNA PROFILE. All rights reserved.</span>
        <span className="row" style={{ gap: 16 }}>
          <span>Customize • Connect • Share</span>
          <span className="chip green" style={{ cursor: "default" }}>100% Free</span>
        </span>
      </footer>
    </div>
  );
}
