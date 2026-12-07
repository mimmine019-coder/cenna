import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Gamepad2,
  Gem,
  Home,
  Package,
  ShieldCheck,
  ShoppingCart,
  User,
  Wallet as WalletIcon,
  Zap,
} from "lucide-react";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { supabaseConfigured } from "../lib/supabase";
import { vnd } from "../lib/format";
import { buttonClass } from "./ui";
import { cn } from "../lib/cn";

const NAV = [
  { to: "/", label: "Trang chủ", icon: Home },
  { to: "/acc", label: "ACC game", icon: Gamepad2 },
  { to: "/kc", label: "KC / Robux", icon: Gem },
  { to: "/combo", label: "Combo", icon: Package },
  { to: "/flash-sale", label: "Flash sale", icon: Zap },
];

const MOBILE_NAV = [
  { to: "/", label: "Trang chủ", icon: Home },
  { to: "/acc", label: "ACC", icon: Gamepad2 },
  { to: "/kc", label: "KC", icon: Gem },
  { to: "/cart", label: "Giỏ hàng", icon: ShoppingCart },
  { to: "/account", label: "Tài khoản", icon: User },
];

export default function Layout() {
  const { user, profile, wallet, isAdmin } = useAuth();
  const { count } = useCart();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      {!supabaseConfigured && (
        <div className="bg-rose-600/90 px-4 py-2 text-center text-xs font-semibold text-white">
          Thiếu cấu hình Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). Ứng dụng chưa thể tải dữ liệu.
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
          <Link to="/" aria-label="CENNA SHOP">
            <Logo />
          </Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-semibold transition",
                    isActive ? "bg-white/10 text-neon" : "text-slate-300 hover:bg-white/5 hover:text-white"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user && wallet && (
              <Link
                to="/wallet"
                className="hidden items-center gap-1.5 rounded-xl border border-mint/25 bg-mint/10 px-3 py-2 text-xs font-bold text-mint transition hover:bg-mint/15 sm:flex"
              >
                <WalletIcon size={14} />
                {vnd(wallet.available)}
              </Link>
            )}

            <Link
              to="/cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
              aria-label="Giỏ hàng"
            >
              <ShoppingCart size={18} />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-neon px-1 text-[10px] font-black text-ink">
                  {count}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden items-center gap-2 md:flex">
                {isAdmin && (
                  <Link to="/admin" className={buttonClass("outline", "sm")}>
                    <ShieldCheck size={14} /> Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-neon to-violet text-[11px] font-black text-ink">
                    {(profile?.username || user.email || "U").charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-24 truncate">{profile?.username || "Tài khoản"}</span>
                </Link>
              </div>
            ) : (
              <Link to="/login" className={buttonClass("primary", "sm", "hidden md:inline-flex")}>
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:pb-16">
        <Outlet />
      </main>

      <footer className="hidden border-t border-white/10 bg-ink-soft/60 md:block">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <Logo />
            <p className="text-sm text-slate-400">
              Uy tín – Giá tốt – ACC game &amp; KC chất lượng. Hệ thống mua bán tài khoản và nạp game tự động 24/7.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 text-sm">
            <div className="space-y-2">
              <p className="font-bold text-white">Danh mục</p>
              <Link to="/acc" className="block text-slate-400 hover:text-neon">ACC game</Link>
              <Link to="/kc" className="block text-slate-400 hover:text-neon">KC / Robux</Link>
              <Link to="/combo" className="block text-slate-400 hover:text-neon">Combo</Link>
              <Link to="/flash-sale" className="block text-slate-400 hover:text-neon">Flash sale</Link>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white">Tài khoản</p>
              <Link to="/wallet" className="block text-slate-400 hover:text-neon">Ví CENNA</Link>
              <Link to="/orders" className="block text-slate-400 hover:text-neon">Đơn hàng</Link>
              <Link to="/account" className="block text-slate-400 hover:text-neon">Hồ sơ</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} CENNA SHOP. Giao dịch được xử lý trên máy chủ.
        </div>
      </footer>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/95 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition",
                    isActive ? "text-neon" : "text-slate-400"
                  )
                }
              >
                <Icon size={20} />
                {item.label}
                {item.to === "/cart" && count > 0 && (
                  <span className="absolute right-[26%] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-neon px-1 text-[9px] font-black text-ink">
                    {count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
