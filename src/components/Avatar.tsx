import type { CSSProperties } from "react";
import { Glyph } from "./Icons";

export type Decoration = {
  slug: string;
  name: string;
  category?: string;
  style: {
    ring?: string;
    glow?: string;
    icon?: string;
    spin?: boolean;
    pulse?: boolean;
    shimmer?: boolean;
  };
} | null;

const SIZES = { sm: 34, md: 52, lg: 96, xl: 132 } as const;

export function Avatar({
  src,
  name,
  size = "md",
  decoration = null,
  showIcon = true,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof SIZES;
  decoration?: Decoration;
  showIcon?: boolean;
}) {
  const px = SIZES[size];
  const style = decoration?.style || {};
  const glow = style.glow || "#9D4EDD";
  const ring = style.ring && style.ring !== "solid" ? style.ring : `linear-gradient(135deg, ${glow}, ${glow}44)`;

  const ringStyle: CSSProperties = {
    background: ring,
    boxShadow: `0 0 26px -4px ${glow}aa`,
    ["--pulse-color" as any]: `${glow}88`,
  };

  const initials = (name || "?")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const inner = (
    <div
      className={`avatar avatar-${size}`}
      style={{ width: px, height: px, fontSize: Math.round(px * 0.32) }}
    >
      {src ? <img src={src} alt={name} loading="lazy" /> : <span>{initials}</span>}
    </div>
  );

  if (!decoration) return inner;

  return (
    <span
      className={`deco-ring ${style.spin ? "spin" : ""} ${style.pulse ? "pulse" : ""}`}
      style={ringStyle}
    >
      {inner}
      {showIcon && style.icon && (
        <span className="deco-icon">
          <Glyph name={style.icon} size={13} />
        </span>
      )}
    </span>
  );
}
