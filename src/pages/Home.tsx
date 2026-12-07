import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  Gamepad2,
  Gem,
  Headphones,
  Package,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { getBanners, getSettings, getStockMap, listProducts, errorMessage } from "../lib/api";
import type { Banner, Product } from "../lib/types";
import { timeLeft } from "../lib/format";
import ProductCard from "../components/ProductCard";
import { Badge, Button, Card, EmptyState, SectionHeading, Spinner, buttonClass } from "../components/ui";

const CATEGORIES = [
  { to: "/acc", title: "ACC game", desc: "Free Fire & Roblox", icon: Gamepad2, tone: "from-neon/25" },
  { to: "/kc", title: "KC / Robux", desc: "Nạp nhanh 24/7", icon: Gem, tone: "from-violet/25" },
  { to: "/combo", title: "Combo", desc: "Tiết kiệm hơn 20%", icon: Package, tone: "from-electric/25" },
  { to: "/flash-sale", title: "Flash sale", desc: "Ưu đãi giới hạn", icon: Zap, tone: "from-gold/25" },
];

const FEATURES = [
  { icon: ShieldCheck, title: "Giao dịch bảo mật", desc: "Thanh toán và số dư ví xử lý hoàn toàn trên máy chủ." },
  { icon: Clock3, title: "Giao hàng tự động", desc: "ACC giao ngay, KC xử lý trong 5–15 phút." },
  { icon: BadgeCheck, title: "Hàng đã xác minh", desc: "Mỗi tài khoản được kiểm tra trước khi lên kệ." },
  { icon: Headphones, title: "Hỗ trợ 24/7", desc: "Đội ngũ trực chiến, phản hồi qua hotline và chat." },
];

export default function Home() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [flash, setFlash] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [banners, setBanners] = useState<Banner[]>([]);
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [nextFeatured, nextFlash, nextStock, nextBanners, nextSettings] = await Promise.all([
          listProducts({ limit: 8 }),
          listProducts({ sale: true, limit: 4 }),
          getStockMap(),
          getBanners(),
          getSettings(),
        ]);
        if (!alive) return;
        setFeatured(nextFeatured);
        setFlash(nextFlash);
        setStock(nextStock);
        setBanners(nextBanners);
        setSettings(nextSettings);
      } catch (err) {
        if (alive) setError(errorMessage(err));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 60000);
    return () => window.clearInterval(id);
  }, []);

  const slogan = String(settings.slogan ?? "Uy tín – Giá tốt – ACC game & KC chất lượng.");
  const saleEndsAt = useMemo(
    () => flash.map((p) => p.sale_ends_at).filter(Boolean).sort()[0] ?? null,
    [flash]
  );

  return (
    <div className="space-y-10">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-panel via-ink-soft to-ink px-5 py-8 md:px-10 md:py-12">
        <div className="grid-noise pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-neon/20 blur-3xl" />

        <div className="relative grid gap-8 md:grid-cols-[1.15fr_0.85fr] md:items-center">
          <div className="space-y-5">
            <Badge tone="neon" className="gap-1.5">
              <Sparkles size={12} /> Gaming marketplace 24/7
            </Badge>

            <h1 className="text-3xl font-black leading-[1.1] tracking-tight text-white md:text-5xl">
              CENNA SHOP
              <span className="mt-2 block text-lg font-bold text-gradient md:text-2xl">{slogan}</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
              Mua ACC Free Fire, Roblox, nạp KC và Robux với ví CENNA. Đơn hàng được xử lý tự động,
              số dư và giao dịch minh bạch, bảo vệ bởi hệ thống máy chủ.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <Link to="/acc" className={buttonClass("primary", "lg")}>
                Mua ACC ngay <ArrowRight size={18} />
              </Link>
              <Link to="/wallet" className={buttonClass("ghost", "lg")}>
                <Wallet size={18} /> Nạp ví
              </Link>
            </div>

            <div className="grid max-w-md grid-cols-3 gap-3 pt-2">
              {[
                ["10.000+", "Đơn đã giao"],
                ["24/7", "Hỗ trợ"],
                ["100%", "Bảo hành"],
              ].map(([value, label]) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                  <p className="text-base font-extrabold text-neon">{value}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative hidden md:block">
            <div className="animate-float-soft glass-strong neon-ring rounded-3xl p-4">
              {featured[0]?.image_url && (
                <img
                  src={featured[0].image_url}
                  alt={featured[0].name}
                  className="h-44 w-full rounded-2xl object-cover"
                />
              )}
              <div className="mt-3 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neon">Đang bán chạy</p>
                <p className="line-clamp-1 text-sm font-bold text-white">
                  {featured[0]?.name ?? "ACC Free Fire chất lượng"}
                </p>
                <p className="text-lg font-extrabold text-white">
                  {featured[0] ? `${new Intl.NumberFormat("vi-VN").format(featured[0].price)}₫` : "—"}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl border border-mint/25 bg-mint/10 px-3 py-2 text-[11px] font-semibold text-mint">
                <span className="flex items-center gap-1.5"><BadgeCheck size={13} /> Đã xác minh</span>
                <span className="animate-pulse-glow">● Online</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <Link key={cat.to} to={cat.to} className="group">
              <Card className="relative overflow-hidden p-4 transition hover:border-neon/30">
                <div className={`pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-gradient-to-b ${cat.tone} to-transparent blur-2xl`} />
                <Icon size={22} className="text-neon" />
                <p className="mt-3 text-sm font-bold text-white">{cat.title}</p>
                <p className="text-[11px] text-slate-400">{cat.desc}</p>
              </Card>
            </Link>
          );
        })}
      </section>

      {loading && <Spinner label="Đang tải sản phẩm..." />}

      {!loading && error && (
        <Card className="border-rose-500/30 p-5 text-sm text-rose-200">
          Không tải được dữ liệu: {error}
        </Card>
      )}

      {/* FLASH SALE */}
      {!loading && flash.length > 0 && (
        <section>
          <SectionHeading
            eyebrow="Ưu đãi giới hạn"
            title="Flash sale đang chạy"
            action={
              <div className="flex items-center gap-2">
                {saleEndsAt && (
                  <Badge tone="gold" className="gap-1">
                    <Clock3 size={12} /> {timeLeft(saleEndsAt)}
                  </Badge>
                )}
                <Link to="/flash-sale" className="text-xs font-semibold text-neon hover:underline">
                  Xem tất cả
                </Link>
              </div>
            }
          />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {flash.map((p) => (
              <ProductCard key={p.id} product={p} stock={stock[p.id]} />
            ))}
          </div>
        </section>
      )}

      {/* FEATURED */}
      {!loading && featured.length > 0 && (
        <section>
          <SectionHeading
            eyebrow="Nổi bật"
            title="Sản phẩm được chọn"
            action={
              <Link to="/acc" className="text-xs font-semibold text-neon hover:underline">
                Xem tất cả
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} stock={stock[p.id]} />
            ))}
          </div>
        </section>
      )}

      {/* BANNERS */}
      {!loading && banners.length > 0 && (
        <section className="grid gap-3 md:grid-cols-2">
          {banners.map((banner) => (
            <Link key={banner.id} to={banner.link_url || "/"} className="group">
              <Card className="relative flex items-center gap-4 overflow-hidden p-4 transition hover:border-violet/40">
                {banner.image_url && (
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white">{banner.title}</p>
                  {banner.subtitle && <p className="mt-1 line-clamp-2 text-xs text-slate-400">{banner.subtitle}</p>}
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-neon">
                    Khám phá <ArrowRight size={12} />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </section>
      )}

      {/* FEATURES */}
      <section>
        <SectionHeading eyebrow="Vì sao chọn CENNA" title="Mua sắm an tâm" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neon/10 text-neon">
                  <Icon size={20} />
                </span>
                <p className="mt-3 text-sm font-bold text-white">{f.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{f.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="glass rounded-2xl p-5 md:p-7">
        <SectionHeading eyebrow="Quy trình" title="Mua chỉ 3 bước" />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { step: "01", title: "Nạp ví CENNA", desc: "Tạo yêu cầu nạp, admin xác nhận và cộng số dư." },
            { step: "02", title: "Chọn sản phẩm", desc: "Thêm ACC, KC hoặc combo vào giỏ hàng." },
            { step: "03", title: "Nhận hàng ngay", desc: "Thanh toán bằng ví, ACC giao ngay, KC trong 15 phút." },
          ].map((s) => (
            <div key={s.step} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet/30 bg-violet/10 text-sm font-black text-violet-300">
                {s.step}
              </span>
              <div>
                <p className="text-sm font-bold text-white">{s.title}</p>
                <p className="mt-1 text-xs text-slate-400">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!loading && featured.length === 0 && !error && (
        <EmptyState
          title="Chưa có sản phẩm"
          description="Kho hàng đang được cập nhật. Vui lòng quay lại sau."
          action={<Button onClick={() => window.location.reload()}>Tải lại</Button>}
        />
      )}
    </div>
  );
}
