import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ReceiptText } from "lucide-react";
import { errorMessage, getMyOrders } from "../lib/api";
import type { Order } from "../lib/types";
import { formatDate, orderStatusLabel, vnd } from "../lib/format";
import { Badge, Card, EmptyState, Spinner, buttonClass } from "../components/ui";

const STATUS_TONE: Record<string, "mint" | "gold" | "neutral" | "rose"> = {
  paid: "gold",
  delivered: "mint",
  pending: "gold",
  cancelled: "rose",
  refunded: "neutral",
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const next = await getMyOrders();
        if (alive) setOrders(next);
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

  if (loading) return <Spinner label="Đang tải đơn hàng..." />;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neon">Lịch sử</p>
          <h1 className="text-2xl font-black text-white">Đơn hàng của tôi</h1>
        </div>
        <Link to="/wallet" className={buttonClass("ghost", "sm")}>
          Nạp ví
        </Link>
      </header>

      {error && <Card className="border-rose-500/30 p-4 text-sm text-rose-200">{error}</Card>}

      {!error && orders.length === 0 && (
        <EmptyState
          icon={<ReceiptText size={34} />}
          title="Chưa có đơn hàng"
          description="Đơn hàng sau khi thanh toán bằng ví sẽ xuất hiện tại đây."
          action={
            <Link to="/acc" className={buttonClass("primary", "md")}>
              Mua ACC ngay
            </Link>
          }
        />
      )}

      <div className="space-y-3">
        {orders.map((order) => {
          const itemCount = order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
          return (
            <Link key={order.id} to={`/orders/${order.id}`} className="block">
              <Card className="flex items-center gap-3 p-4 transition hover:border-neon/30">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet/10 text-violet-300">
                  <ReceiptText size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-white">{order.code}</p>
                    <Badge tone={STATUS_TONE[order.status] ?? "neutral"}>{orderStatusLabel[order.status]}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {formatDate(order.created_at)} • {itemCount} sản phẩm
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-neon">{vnd(order.total)}</p>
                  <span className="mt-0.5 inline-flex items-center text-[10px] text-slate-500">
                    Chi tiết <ChevronRight size={12} />
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
