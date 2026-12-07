import {
  BadgeCheck,
  Code2,
  Palette,
  PenTool,
  Sparkles,
  Heart,
  Gift,
  Crown,
  Zap,
  Cpu,
  Leaf,
  Flower2,
  Orbit,
  Rocket,
  Flame,
  Snowflake,
  Layers,
  Flower,
  Moon,
  Minus,
  MessageCircle,
  Music2,
  Youtube,
  Instagram,
  Github,
  Music,
  Gamepad2,
  Twitter,
  Globe,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const ICON_MAP: Record<string, LucideIcon> = {
  BadgeCheck,
  Code2,
  Palette,
  PenTool,
  Sparkles,
  Heart,
  Gift,
  Crown,
  Zap,
  Cpu,
  Leaf,
  Flower2,
  Orbit,
  Rocket,
  Flame,
  Snowflake,
  Layers,
  Flower,
  Moon,
  Minus,
};

export function Glyph({ name, size = 16 }: { name?: string | null; size?: number }) {
  const C = (name && ICON_MAP[name]) || Crown;
  return <C size={size} />;
}

const PLATFORM_ICONS: Record<string, LucideIcon> = {
  discord: MessageCircle,
  tiktok: Music2,
  youtube: Youtube,
  instagram: Instagram,
  github: Github,
  spotify: Music,
  roblox: Gamepad2,
  x: Twitter,
  website: Globe,
};

export function PlatformIcon({ platform, size = 17 }: { platform: string; size?: number }) {
  const C = PLATFORM_ICONS[platform] || Globe;
  return <C size={size} />;
}

export function BadgeIcon({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  const C = ICON_MAP[name] || Crown;
  return (
    <span
      className="badge-icon"
      style={{ background: `${color}1f`, borderColor: `${color}55`, color }}
      title={name}
    >
      <C size={Math.round(size * 0.48)} />
    </span>
  );
}
