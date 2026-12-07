import {
  Music,
  MessageCircle,
  Music2,
  Gamepad2,
  Youtube,
  Github,
  Globe,
  Type,
  Image as ImageIcon,
  ArrowUpRight,
} from "lucide-react";

export type Widget = {
  id: number;
  type: string;
  title: string;
  config: Record<string, any>;
  visible: boolean;
  sort_order: number;
};

const ICONS: Record<string, any> = {
  music: Music,
  discord: MessageCircle,
  spotify: Music2,
  roblox: Gamepad2,
  youtube: Youtube,
  github: Github,
  social: Globe,
  text: Type,
  image: ImageIcon,
};

export function WidgetCard({ widget, onInteract }: { widget: Widget; onInteract?: (widget: Widget) => void }) {
  const Icon = ICONS[widget.type] || Globe;
  const cfg = widget.config || {};
  const link = (href: string, label: string) => (
    <a
      className="btn btn-ghost btn-sm"
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => onInteract?.(widget)}
    >
      {label} <ArrowUpRight size={13} />
    </a>
  );

  let body: React.ReactNode = null;
  switch (widget.type) {
    case "text":
      body = <p style={{ whiteSpace: "pre-wrap" }}>{cfg.text || "Empty text widget"}</p>;
      break;
    case "image":
      body = cfg.url ? (
        <div className="stack" style={{ gap: 6 }}>
          <img src={cfg.url} alt={cfg.caption || widget.title} style={{ borderRadius: 10 }} />
          {cfg.caption && <span className="tiny muted">{cfg.caption}</span>}
        </div>
      ) : (
        <span className="muted">No image set</span>
      );
      break;
    case "discord":
      body = (
        <div className="stack" style={{ gap: 8 }}>
          <span>{cfg.server ? `Server: ${cfg.server}` : "Discord community"}</span>
          {link(cfg.server ? `https://discord.gg/${String(cfg.server).replace(/^https?:\/\/\S+/, "")}` : "https://discord.com", "Join Discord")}
        </div>
      );
      break;
    case "spotify":
      body = cfg.url ? link(cfg.url, "Open Spotify") : <span className="muted">No playlist set</span>;
      break;
    case "roblox":
      body = cfg.username ? (
        <div className="stack" style={{ gap: 8 }}>
          <span>@{cfg.username}</span>
          {link(`https://www.roblox.com/users/profile?username=${encodeURIComponent(cfg.username)}`, "Roblox profile")}
        </div>
      ) : (
        <span className="muted">No username set</span>
      );
      break;
    case "youtube":
      body = cfg.url ? link(cfg.url, "Watch on YouTube") : <span className="muted">No video set</span>;
      break;
    case "github":
      body = cfg.username ? (
        <div className="stack" style={{ gap: 8 }}>
          <span>@{cfg.username}</span>
          {link(`https://github.com/${encodeURIComponent(cfg.username)}`, "GitHub profile")}
        </div>
      ) : (
        <span className="muted">No username set</span>
      );
      break;
    case "social":
      body = <span>{cfg.label || "Follow me on social media"}</span>;
      break;
    case "music":
      body = (
        <div className="row" style={{ gap: 8 }}>
          <span className="status-dot" />
          <span>Music player is active on this profile</span>
        </div>
      );
      break;
    default:
      body = <span className="muted">Unsupported widget</span>;
  }

  return (
    <div className="widget-card">
      <div className="wh">
        <Icon /> {widget.title}
      </div>
      <div className="wbody">{body}</div>
    </div>
  );
}
