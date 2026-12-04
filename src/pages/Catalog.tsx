import { useEffect, useMemo, useState } from "react";
import { PackageSearch } from "lucide-react";
import { errorMessage, getStockMap, listProducts } from "../lib/api";
import type { GameKey, Product, ProductType } from "../lib/types";
import ProductCard from "../components/ProductCard";
import { Card, EmptyState, Select, Spinner } from "../components/ui";
import { cn } from "../lib/cn";

const GAMES: { key: "all" | GameKey; label: string }[] = [
  { key: "all", label: "Tất cả game" },
  { key: "freefire", label: "Free Fire" },
  { key: "roblox", label: "Roblox" },
];

export default function Catalog({
  type,
  sale,
  eyebrow,
  title,
  description,
}: {
  type?: ProductType;
  sale?: boolean;
  eyebrow: string;
  title: string;
  description: string;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [game, setGame] = useState<"all" | GameKey>("all");
  const [sort, setSort] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const [nextProducts, nextStock] = await Promise.all([
          listProducts({ type, sale }),
          getStockMap(),
        ]);
        if (!alive) return;
        setProducts(nextProducts);
        setStock(nextStock);
        setError("");
      } catch (err) {
        if (alive) setError(errorMessage(err));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [type, sale]);

  const visible = useMemo(() => {
    const price = (p: Product) =>
      p.sale_price != null && (!p.sale_ends_at || new Date(p.sale_ends_at).getTime() > Date.now())
        ? p.sale_price
        : p.price;

    const list = products.filter((p) => game === "all" || p.game === game);
    if (sort === "price-asc") return [...list].sort((a, b) => price(a) - price(b));
    if (sort === "price-desc") return [...list].sort((a, b) => price(b) - price(a));
    return list;
  }, [products, game, sort]);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neon">{eyebrow}</p>
        <h1 className="text-2xl font-black tracking-tight text-white md:text-3xl">{title}</h1>
        <p className="max-w-2xl text-sm text-slate-400">{description}</p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {GAMES.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => setGame(g.key)}
              className={cn(
                "whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition",
                game === g.key
                  ? "border-neon/50 bg-neon/15 text-neon"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Sắp xếp</span>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-9 w-40 py-0 text-xs"
          >
            <option value="featured">Nổi bật</option>
            <option value="price-asc">Giá thấp → cao</option>
            <option value="price-desc">Giá cao → thấp</option>
          </Select>
        </div>
      </div>

      {loading && <Spinner label="Đang tải sản phẩm..." />}

      {!loading && error && (
        <Card className="border-rose-500/30 p-5 text-sm text-rose-200">Không tải được sản phẩm: {error}</Card>
      )}

      {!loading && !error && visible.length === 0 && (
        <EmptyState
          icon={<PackageSearch size={34} />}
          title="Chưa có sản phẩm phù hợp"
          description="Danh mục này đang được cập nhật. Thử chọn game khác hoặc quay lại sau."
        />
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} stock={stock[p.id]} />
          ))}
        </div>
      )}
    </div>
  );
}
