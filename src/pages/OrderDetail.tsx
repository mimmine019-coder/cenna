import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Clock3, Copy, KeyRound, ReceiptText } from "lucide-react";
import { errorMessage, getOrder } from "../lib/api";
import type { Order, OrderCredential } from "../lib/types";
import { formatDate, orderStatusLabel, vnd } from "../lib/format";
import { useToast } from "../context/ToastContext";
import { Badge, Button, Card, EmptyState, Spinner, buttonClass } from "../components/ui";

function CredentialRow({ credential }: { credential: OrderCredential }) {
  const { toast } = useToast();

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast(`Đã copy ${label}`, "success");
    } catch {
      toast("Trình duyệt không cho phép copy tự động.", "error");
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-400">Tài khoản</span>
        <span className="flex items-center gap-2 font-mono font-semibold text-white">
          {credential.username}
          <button type="button" onClick={() => copy(credential.username, "tài khoản")} aria-label="Copy tài khoản">
            <Copy size={13} className="text-slate-400 hover:text-neon" />
          </button>
        </span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-slate-400">Mật khẩu</span>
        <span className="flex items-center gap-2 font-mono font-semibold text-white">
          {credential.password}
          <button type="button" onClick={() => copy(credential.password, "mật khẩu")} aria-label="Copy mật khẩu">
            <Copy size={13} className="text-slate-400 hover:text-neon" />
          </button>
        </span>
      </div>
      {credential.note && <p className="mt-1.5 text-[11px] text-slate-500">{credential.note}</p>}
    </div>
  );
}

export default function OrderDetail() {
  const { id = "" } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const next = await getOrder(id);
        if (alive) setOrder(next);
      } catch (err) {
        if (alive) setError(errorMessage(err));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  if (loading) return <Spinner label="Đang tải đơn hàng..." />;

  if (!order) {
    return (
      <EmptyState
        icon={<ReceiptText size={34} />}
        title="Không tìm thấy đơn hàng"
        description={error || "Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn."}
        action={
          <Link to="/orders" className={buttonClass("primary", "md")}>
            Về danh sách đơn
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-neon">
        <ArrowLeft size={14} /> Đơn hàng của tôi
      </Link>

      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Mã đơn</p>
            <h1 className="text-xl font-black text-white">{order.code}</h1>
          </div>
          <Badge tone={order.status === "delivered" ? "mint" : order.status === "paid" ? "gold" : "neutral"}>
            {orderStatusLabel[order.status]}
          </Badge>
        </div>
        <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
          <p>Ngày tạo: <span className="text-white">{formatDate(order.created_at)}</span></p>
          <p>Thanh toán: <span className="text-white">{formatDate(order.paid_at)}</span></p>
          {order.delivered_at && (
            <p>Giao hàng: <span className="text-white">{formatDate(order.delivered_at)}</span></p>
          )}
          {order.voucher_code && (
            <p>Mã giảm giá: <span className="text-white">{order.voucher_code}</span></p>
          )}
        </div>
        {order.note && (
          <p className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-xs text-slate-300">
            Ghi chú: {order.note}
          </p>
        )}
      </Card>

      <div className="space-y-3">
        {order.items?.map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-white">{item.product_name}</p>
                <p className="text-[11px] text-slate-500">
                  {vnd(item.unit_price)} × {item.quantity}
                </p>
              </div>
              <Badge tone={item.status === "delivered" ? "mint" : "gold"}>
                {item.status === "delivered" ? (
                  <>
                    <Check size={11} /> Đã giao
                  </>
                ) : (
                  <>
                    <Clock3 size={11} /> Đang xử lý
                  </>
                )}
              </Badge>
            </div>

            {item.credentials && item.credentials.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neon">
                  <KeyRound size={12} /> Thông tin đăng nhập
                </p>
                {item.credentials.map((credential, index) => (
                  <CredentialRow key={`${item.id}-${index}`} credential={credential} />
                ))}
                <p className="text-[10px] text-slate-500">
                  Đổi mật khẩu ngay sau khi nhận. Không chia sẻ thông tin này cho người khác.
                </p>
              </div>
            )}

            {item.status === "pending" && (
              <p className="mt-3 rounded-xl border border-gold/20 bg-gold/5 p-2.5 text-[11px] text-gold">
                Sản phẩm này được giao thủ công. Admin đang xử lý đơn của bạn.
              </p>
            )}
          </Card>
        ))}
      </div>

      <Card className="space-y-2 p-4 text-sm">
        <div className="flex justify-between text-slate-400">
          <span>Tạm tính</span>
          <span className="text-white">{vnd(order.subtotal)}</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between text-mint">
            <span>Giảm giá</span>
            <span>-{vnd(order.discount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-white/10 pt-2 text-base font-extrabold">
          <span className="text-white">Tổng thanh toán</span>
          <span className="text-neon">{vnd(order.total)}</span>
        </div>
      </Card>

      <div className="flex gap-2">
        <Link to="/orders" className={buttonClass("ghost", "md")}>
          Danh sách đơn
        </Link>
        <Link to="/acc" className={buttonClass("primary", "md")}>
          Tiếp tục mua
        </Link>
      </div>
    </div>
  );
}
