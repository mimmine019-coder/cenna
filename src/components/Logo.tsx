import { Crown } from "lucide-react";
import { Link } from "react-router-dom";

export function CrownMark({ size = 22 }: { size?: number }) {
  return <Crown size={size} strokeWidth={2.2} />;
}

export function Logo({ to = "/", sub = "PROFILE" }: { to?: string; sub?: string }) {
  return (
    <Link to={to} className="brand" aria-label="CENNA PROFILE home">
      <span className="brand-mark">
        <CrownMark />
      </span>
      <span className="brand-text">
        <span className="brand-name">CENNA</span>
        <span className="brand-sub">{sub}</span>
      </span>
    </Link>
  );
}
