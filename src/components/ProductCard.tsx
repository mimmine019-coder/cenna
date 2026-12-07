import { Link } from "react-router-dom";
import { ShoppingCart, Zap } from "lucide-react";
import type { Product } from "../lib/types";
import { discountPercent, effectivePrice, gameLabel, isOnSale, typeLabel, vnd } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { Badge, Button, Card } from "./ui";

export default function ProductCard({ product, stock }: { product: Product; stock?: number }) {
  const { add } = useCart();
  const { toast } = useToast();
  const sale = isOnSale(product);
  const soldOut = stock === 0;

  return (
    <Card className="group flex flex-col overflow-hidden transition duration-300 hover:border-neon/30 hover:shadow-[0_24px_60px_-30px_rgba(34,211,238,0.5)]">
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-panel">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-panel-2 to-ink text-3xl font-black text-white/20">
              {product.name.charAt(0)}
            </div>
          )}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
            <Badge tone={product.game === "freefire" ? "gold" : "violet"}>{gameLabel[product.game]}</Badge>
            {sale && <Badge tone="rose">-{discountPercent(product)}%</Badge>}
          </div>
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/70 backdrop-blur-[2px]">
              <span className="rounded-full border border-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                Hết hàng
              </span>
            </div>
          )}
        </div>

        <div className="space-y-1.5 p-4 pb-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            {typeLabel[product.type]}
          </p>
          <h3 className="line-clamp-2 min-h-10 text-sm font-bold leading-snug text-white">{product.name}</h3>
          <div className="flex flex-wrap items-baseline gap-2 pt-0.5">
            <span className="text-base font-extrabold text-neon">{vnd(effectivePrice(product))}</span>
            {sale && <span className="text-xs text-slate-500 line-through">{vnd(product.price)}</span>}
          </div>
        </div>
      </Link>

      <div className="mt-auto flex items-center justify-between gap-2 p-4 pt-2">
        <span className="text-[11px] font-semibold text-slate-500">
          {soldOut ? "Tạm hết" : stock == null ? "Sẵn hàng" : `Còn ${stock}`}
        </span>
        <Button
          size="sm"
          variant={sale ? "gold" : "neon"}
          disabled={soldOut}
          onClick={() => {
            add(product);
            toast(`Đã thêm "${product.name}" vào giỏ`, "success");
          }}
        >
          {sale ? <Zap size={14} /> : <ShoppingCart size={14} />}
          Thêm
        </Button>
      </div>
    </Card>
  );
}
