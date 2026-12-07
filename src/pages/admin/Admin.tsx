import { useState } from "react";
import {
  Banknote,
  Image,
  KeyRound,
  LayoutDashboard,
  Package,
  ReceiptText,
  ScrollText,
  Settings,
  Ticket,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { cn } from "../../lib/cn";
import Overview from "./Overview";
import { ProductsAdmin, UnitsAdmin, FlashAdmin } from "./CatalogAdmin";
import { OrdersAdmin, DepositsAdmin, UsersAdmin } from "./CommerceAdmin";
import { VouchersAdmin, BannersAdmin, SettingsAdmin, LogsAdmin } from "./ContentAdmin";

type TabId =
  | "overview"
  | "products"
  | "units"
  | "orders"
  | "deposits"
  | "users"
  | "vouchers"
  | "flash"
  | "banners"
  | "settings"
  | "logs";

const TABS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { id: "products", label: "Sản phẩm", icon: Package },
  { id: "units", label: "Kho ACC", icon: KeyRound },
  { id: "orders", label: "Đơn hàng", icon: ReceiptText },
  { id: "deposits", label: "Nạp tiền", icon: Banknote },
  { id: "users", label: "Người dùng & ví", icon: Users },
  { id: "vouchers", label: "Voucher", icon: Ticket },
  { id: "flash", label: "Flash sale", icon: Zap },
  { id: "banners", label: "Banner", icon: Image },
  { id: "settings", label: "Cài đặt", icon: Settings },
  { id: "logs", label: "Nhật ký", icon: ScrollText },
];

export default function Admin() {
  const [tab, setTab] = useState<TabId>("overview");

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-violet-300">Admin</p>
          <h1 className="text-2xl font-black text-white">Bảng điều khiển CENNA</h1>
          <p className="mt-1 text-xs text-slate-400">
            Quyền quản trị được kiểm tra trên máy chủ bằng RLS và hàm SECURITY DEFINER.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-mint/25 bg-mint/10 px-3 py-2 text-xs font-semibold text-mint">
          <Wallet size={14} /> Ví &amp; giao dịch an toàn
        </div>
      </header>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition",
                tab === t.id
                  ? "border-violet/50 bg-violet/15 text-violet-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && <Overview />}
      {tab === "products" && <ProductsAdmin />}
      {tab === "units" && <UnitsAdmin />}
      {tab === "orders" && <OrdersAdmin />}
      {tab === "deposits" && <DepositsAdmin />}
      {tab === "users" && <UsersAdmin />}
      {tab === "vouchers" && <VouchersAdmin />}
      {tab === "flash" && <FlashAdmin />}
      {tab === "banners" && <BannersAdmin />}
      {tab === "settings" && <SettingsAdmin />}
      {tab === "logs" && <LogsAdmin />}
    </div>
  );
}
