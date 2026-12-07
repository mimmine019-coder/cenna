import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Minus, Plus, ShoppingCart, TicketPercent, Trash2, Wallet } from "lucide-react";
import { checkVoucher, errorMessage, placeOrder } from "../lib/api";
import { effectivePrice, vnd } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Badge, Button, Card, EmptyState, Field, Input, Textarea, buttonClass } from "../components/ui";

export default function Cart() {
  const { lines, subtotal, setQuantity, remove, clear } = useCart();
  const { user, wallet, refreshWallet } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [voucher, setVoucher] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [note, setNote] = useState("");
  const [checking, setChecking] = useState(false);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    setApplied(null);
  }, [subtotal]);

  const discount = applied?.discount ?? 0;
  const total = Math.max(subtotal - discount, 0);
  const balance = wallet?.available ?? 0;
  const shortfall = user && total > balance ? total - balance : 0;

  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines]);

  const applyVoucher = async () => {
    if (!voucher.trim()) {
      toast("Vui lòng nhập mã giảm giá.", "error");
      return;
    }
    setChecking(true);
    try {
      const result = await checkVoucher(voucher, subtotal);
      if (!result.valid) {
        setApplied(null);
        toast(result.message || "Mã giảm giá không hợp lệ.", "error");
        return;
      }
      setApplied({ code: result.code ?? voucher.trim().toUpperCase(), discount: result.discount ?? 0 });
      toast(`Đã áp dụng mã ${result.code}`, "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setChecking(false);
    }
  };

  const checkout = async () => {
    if (!user) {
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    if (lines.length === 0) return;

    setPlacing(true);
    try {
      const orderId = await placeOrder(
        lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
        applied?.code ?? null,
        note.trim() || null
      );
      clear();
      setApplied(null);
      setVoucher("");
      setNote("");
      await refreshWallet();
      toast("Đặt hàng thành công, đang mở đơn hàng...", "success");
      navigate(`/orders/${orderId}`);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setPlacing(false);
    }
  };

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingCart size={36} />}
        title="Giỏ hàng đang trống"
        description="Thêm ACC game, KC hoặc combo vào giỏ để bắt đầu."
        action={
          <Link to="/acc" className={buttonClass("primary", "md")}>
            Khám phá sản phẩm
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neon">Giỏ hàng</p>
        <h1 className="text-2xl font-black text-white">Thanh toán ({itemCount} sản phẩm)</h1>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {lines.map((line) => {
            const price = effectivePrice(line.product);
            return (
              <Card key={line.product.id} className="flex gap-3 p-3">
                <Link to={`/product/${line.product.slug}`} className="shrink-0">
                  <img
                    src={line.product.image_url || "/products/combo.svg"}
                    alt={line.product.name}
                    className="h-20 w-24 rounded-xl object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${line.product.slug}`}
                    className="line-clamp-2 text-sm font-bold text-white hover:text-neon"
                  >
                    {line.product.name}
                  </Link>
                  <p className="mt-1 text-sm font-extrabold text-neon">{vnd(price)}</p>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center rounded-lg border border-white/10 bg-white/5">
                      <button
                        type="button"
                        className="px-2 py-1.5 text-slate-300 disabled:opacity-40"
                        onClick={() => setQuantity(line.product.id, line.quantity - 1)}
                        disabled={line.quantity <= 1}
                        aria-label="Giảm"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-white">{line.quantity}</span>
                      <button
                        type="button"
                        className="px-2 py-1.5 text-slate-300 disabled:opacity-40"
                        onClick={() => setQuantity(line.product.id, line.quantity + 1)}
                        disabled={line.quantity >= 20}
                        aria-label="Tăng"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => remove(line.product.id)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 transition hover:text-rose-300"
                    >
                      <Trash2 size={13} /> Xoá
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}

          <button
            type="button"
            onClick={clear}
            className="text-xs font-semibold text-slate-500 hover:text-rose-300"
          >
            Xoá toàn bộ giỏ hàng
          </button>
        </div>

        <Card className="h-fit space-y-4 p-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Tóm tắt đơn hàng</h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Tạm tính</span>
              <span className="font-semibold text-white">{vnd(subtotal)}</span>
            </div>
            {applied && (
              <div className="flex justify-between text-mint">
                <span>Mã {applied.code}</span>
                <span className="font-semibold">-{vnd(applied.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2 text-base font-extrabold">
              <span className="text-white">Tổng cộng</span>
              <span className="text-neon">{vnd(total)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Field label="Mã giảm giá">
              <div className="flex gap-2">
                <Input
                  value={voucher}
                  onChange={(e) => setVoucher(e.target.value.toUpperCase())}
                  placeholder="WELCOME10"
                />
                <Button variant="ghost" onClick={applyVoucher} loading={checking} type="button">
                  <TicketPercent size={16} />
                </Button>
              </div>
            </Field>
          </div>

          <Field label="Ghi chú đơn hàng" hint="Ví dụ: UID Free Fire, username Roblox">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhập thông tin nhận hàng..." />
          </Field>

          {user ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Wallet size={13} /> Số dư ví
                </span>
                <span className="font-bold text-mint">{vnd(balance)}</span>
              </div>
              {shortfall > 0 && (
                <p className="mt-2 text-[11px] font-semibold text-rose-300">
                  Thiếu {vnd(shortfall)}.{" "}
                  <Link to="/wallet" className="underline">
                    Nạp thêm
                  </Link>
                </p>
              )}
            </div>
          ) : (
            <Badge tone="gold">Đăng nhập để thanh toán bằng ví</Badge>
          )}

          <Button size="lg" className="w-full" onClick={checkout} loading={placing} disabled={shortfall > 0 && !!user}>
            {user ? (
              <>
                {placing ? <Loader2 size={16} className="animate-spin" /> : <Wallet size={18} />}
                Thanh toán {vnd(total)}
              </>
            ) : (
              "Đăng nhập để thanh toán"
            )}
          </Button>

          <p className="text-center text-[10px] leading-relaxed text-slate-500">
            Số dư được kiểm tra và trừ trên máy chủ. Giá và tồn kho được xác thực lại khi đặt hàng.
          </p>
        </Card>
      </div>
    </div>
  );
}
