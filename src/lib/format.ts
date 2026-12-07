export function nf(n: number | null | undefined) {
  const v = Number(n || 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(v);
}

export function fullNumber(n: number | null | undefined) {
  return new Intl.NumberFormat("en-US").format(Number(n || 0));
}

export function timeAgo(iso: string | null | undefined) {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function joined(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function bytes(size: number) {
  if (!size) return "0 B";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function duration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export const PLATFORM_LABELS: Record<string, string> = {
  discord: "Discord",
  tiktok: "TikTok",
  youtube: "YouTube",
  instagram: "Instagram",
  github: "GitHub",
  spotify: "Spotify",
  roblox: "Roblox",
  x: "X",
  website: "Website",
};

export function activityText(type: string, ref: string | null) {
  switch (type) {
    case "view":
      return "Someone viewed your profile";
    case "like":
      return "Someone liked your profile";
    case "link_click":
      return `Link clicked${ref ? `: ${ref}` : ""}`;
    case "widget_click":
      return `Widget clicked${ref ? `: ${ref}` : ""}`;
    case "music_play":
      return `Track played${ref ? `: ${ref}` : ""}`;
    default:
      return "Profile activity";
  }
}
