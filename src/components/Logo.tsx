import { Zap } from "lucide-react";
import { cn } from "../lib/cn";

export default function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon via-electric to-violet text-ink shadow-[0_10px_30px_-10px_rgba(34,211,238,0.9)]">
        <Zap size={18} strokeWidth={2.6} />
      </span>
      <span className="text-lg font-black leading-none tracking-tight">
        <span className="text-white">CENNA</span>
        <span className="text-gradient">SHOP</span>
      </span>
    </span>
  );
}
