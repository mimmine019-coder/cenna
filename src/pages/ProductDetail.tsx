import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Clock3, Minus, Plus, ShieldCheck, ShoppingCart, Zap } from "lucide-react";
import {
  errorMessage,
  getProductBySlug,
  getProductStock,
  listProducts,
} from "../lib/api";
import type { Product } from "../lib/types";
import { discountPercent, effectivePrice, gameLabel, isOnSale, typeLabel, vnd } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import ProductCard from "../components/ProductCard";
import { Badge, Button, Card, SectionHeading, Spinner, buttonClass } from "../components/ui";

export default function ProductDetail() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [stock, setStock] = useState(0);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const next = await getProductBySlug(slug);
        if (!alive) return;
        setProduct(next);
        if (next) {
          const [nextStock, nextRelated] = await Promise.all([
            getProductStock(next.id),
            listProducts({ type: next.type, limit: 5 }),
          ]);
          if (!alive) return;
          setStock(nextStock);
          setRelated(nextRelated.filter((p) => p.id !== next.id).slice(0, 4));
        }
      } catch (err) {
        if (alive) setError(errorMessage(err));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) return <Spinner label="Đang tải sản phẩm..." />;

  if (!product) {
    return (
      <div className="glass mx-auto max-w-md rounded-2xl p-8 text-center">
        <h1 className="text-lg font-bold text-white">Không tìm thấy sản phẩm</h1>
        <p className="mt-2 text-sm text-slate-400">{error || "Sản phẩm có thể đã ngừng bán."}</p>
        <Link to="/acc" className={buttonClass("primary", "md", "mt-5")}>
          Xem ACC game
        </Link>
      </div>
    );
  }

  const sale = isOnSale(product);
  const soldOut = stock <= 0;

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-neon">
        <ArrowLeft size={14} /> Trang chủ
      </Link>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="relative aspect-[4/3] bg-panel">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-5xl font-black text-white/15">
                {product.name.charAt(0)}
              </div>
            )}
            <div className="absolute left-3 top-3 flex gap-2">
              <Badge tone={product.game === "freefire" ? "gold" : "violet"}>{gameLabel[product.game]}</Badge>
              {sale && <Badge tone="rose">-{discountPercent(product)}%</Badge>}
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neon">
              {typeLabel[product.type]}
            </p>
            <h1 className="text-2xl font-black leading-tight text-white md:text-3xl">{product.name}</h1>
            <div className="flex flex-wrap items-end gap-2">
              <span className="text-2xl font-extrabold text-neon">{vnd(effectivePrice(product))}</span>
              {sale && <span className="text-sm text-slate-500 line-through">{vnd(product.price)}</span>}
              {sale && <Badge tone="gold">Tiết kiệm {vnd(product.price - effectivePrice(product))}</Badge>}
            </div>
            <p className="text-xs font-semibold text-slate-400">
              {soldOut ? "Tạm hết hàng" : `Còn ${stock} sản phẩm`}
            </p>
          </div>

          <Card className="space-y-2 p-4 text-xs text-slate-300">
            <p className="flex items-center gap-2">
              <Clock3 size={14} className="text-neon" />
              {product.type === "account"
                ? "Giao thông tin đăng nhập ngay sau khi thanh toán."
                : "Xử lý trong 5–15 phút sau khi đơn được xác nhận."}
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-mint" />
              Thanh toán bằng ví CENNA, số dư được kiểm tra trên máy chủ.
            </p>
            <p className="flex items-center gap-2">
              <Check size={14} className="text-violet-300" />
              Hỗ trợ đổi/hoàn nếu sản phẩm lỗi trong 24 giờ.
            </p>
          </Card>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-white/10 bg-white/5">
              <button
                type="button"
                className="px-3 py-2.5 text-slate-300 disabled:opacity-40"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Giảm số lượng"
              >
                <Minus size={15} />
              </button>
              <span className="w-9 text-center text-sm font-bold text-white">{quantity}</span>
              <button
                type="button"
                className="px-3 py-2.5 text-slate-300 disabled:opacity-40"
                onClick={() => setQuantity((q) => Math.min(20, Math.max(1, Math.min(q + 1, stock || 1))))}
                disabled={soldOut || quantity >= Math.min(stock, 20)}
                aria-label="Tăng số lượng"
              >
                <Plus size={15} />
              </button>
            </div>
            <span className="text-xs text-slate-500">Tối đa 20 / đơn</span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              size="lg"
              className="flex-1"
              disabled={soldOut}
              onClick={() => {
                add(product, quantity);
                toast(`Đã thêm "${product.name}" vào giỏ`, "success");
              }}
            >
              <ShoppingCart size={18} /> Thêm vào giỏ
            </Button>
            <Button
              size="lg"
              variant={sale ? "gold" : "neon"}
              className="flex-1"
              disabled={soldOut}
              onClick={() => {
                add(product, quantity);
                navigate("/cart");
              }}
            >
              <Zap size={18} /> Mua ngay
            </Button>
          </div>
        </div>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-white">Mô tả sản phẩm</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">{product.description}</p>
      </Card>

      {related.length > 0 && (
        <section>
          <SectionHeading eyebrow="Có thể bạn thích" title="Sản phẩm tương tự" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
