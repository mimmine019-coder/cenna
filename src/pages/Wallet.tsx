import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote, Clock3, History, Loader2, Wallet as WalletIcon } from "lucide-react";
import {
  createDeposit,
  errorMessage,
  getMyDeposits,
  getMyTransactions,
  getSettings,
} from "../lib/api";
import type { DepositMethod, DepositRequest, WalletTransaction } from "../lib/types";
import { depositStatusLabel, formatDate, methodLabel, vnd } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Badge, Button, Card, EmptyState, Field, Input, Select, Spinner } from "../components/ui";
import { cn } from "../lib/cn";

const PRESETS = [50000, 100000, 200000, 500000, 1000000];

const TX_LABEL: Record<string, string> = {
  deposit: "Nạp tiền",
  purchase: "Thanh toán",
  refund: "Hoàn tiền",
  adjustment: "Admin điều chỉnh",
};

export default function Wallet() {
  const { wallet, refreshWallet } = useAuth();

  const { toast } = useToast();

  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [tab, setTab] = useState<"transactions" | "deposits">("transactions");
  const [amount, setAmount] = useState("100000");
  const [method, setMethod] = useState<DepositMethod>("vietqr");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [nextTransactions, nextDeposits, nextSettings] = await Promise.all([
        getMyTransactions(),
        getMyDeposits(),
        getSettings(),
        refreshWallet(),
      ]);
      setTransactions(nextTransactions);
      setDeposits(nextDeposits);
      setSettings(nextSettings);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [toast, refreshWallet]);

  useEffect(() => {
    load();
  }, [load]);

  const submitDeposit = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 10000 || value > 50000000) {
      toast("Số tiền nạp phải từ 10.000₫ đến 50.000.000₫.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await createDeposit(Math.round(value), method, reference);
      toast("Đã gửi yêu cầu nạp tiền. Admin sẽ xác nhận và cộng số dư.", "success");
      setReference("");
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const methodInfo = String(
    method === "momo"
      ? settings.momo_number ?? "Chưa cấu hình"
      : method === "zalopay"
        ? settings.zalopay_number ?? "Chưa cấu hình"
        : settings.bank_info ?? "Chưa cấu hình"
  );

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neon">Ví CENNA</p>
        <h1 className="text-2xl font-black text-white">Số dư &amp; nạp tiền</h1>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="relative overflow-hidden p-5">
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-mint/20 blur-2xl" />
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <WalletIcon size={14} /> Số dư khả dụng
          </p>
          <p className="mt-2 text-3xl font-black text-mint">{vnd(wallet?.available ?? 0)}</p>
          <p className="mt-1 text-[11px] text-slate-500">Dùng để thanh toán mọi đơn hàng.</p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Clock3 size={14} /> Đang chờ duyệt
          </p>
          <p className="mt-2 text-3xl font-black text-gold">{vnd(wallet?.pending ?? 0)}</p>
          <p className="mt-1 text-[11px] text-slate-500">Số tiền chờ admin xác nhận nạp.</p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card className="h-fit min-w-0 space-y-4 p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
            <Banknote size={16} className="text-neon" /> Nạp tiền
          </h2>

          <Field label="Số tiền (VND)">
            <Input
              type="number"
              min={10000}
              max={50000000}
              step={10000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition",
                  Number(amount) === preset
                    ? "border-neon/50 bg-neon/15 text-neon"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                )}
              >
                {vnd(preset)}
              </button>
            ))}
          </div>

          <Field label="Phương thức">
            <Select value={method} onChange={(e) => setMethod(e.target.value as DepositMethod)}>
              <option value="vietqr">VietQR</option>
              <option value="bank">Chuyển khoản ngân hàng</option>
              <option value="momo">MoMo</option>
              <option value="zalopay">ZaloPay</option>
            </Select>
          </Field>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <p className="text-slate-400">Thông tin nhận tiền</p>
            <p className="mt-1 font-semibold text-white">{methodInfo}</p>
            <p className="mt-2 text-[11px] text-slate-500">
              Ghi nội dung chuyển khoản là email tài khoản CENNA của bạn để admin đối chiếu.
            </p>
          </div>

          <Field label="Nội dung chuyển khoản" hint="Không bắt buộc, giúp đối chiếu nhanh hơn.">
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="VD: nap vi cenna"
            />
          </Field>

          <Button className="w-full" size="lg" onClick={submitDeposit} loading={submitting}>
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Banknote size={17} />}
            Gửi yêu cầu nạp
          </Button>

          <p className="text-[10px] leading-relaxed text-slate-500">
            Số dư chỉ được cộng sau khi admin duyệt trên hệ thống. Người dùng không thể tự thay đổi số dư.
          </p>
        </Card>

        <Card className="min-w-0 p-4">
          <div className="mb-3 flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            {[
              { id: "transactions" as const, label: "Giao dịch", icon: History },
              { id: "deposits" as const, label: "Yêu cầu nạp", icon: Banknote },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition",
                    tab === t.id ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
                  )}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </div>

          {loading ? (
            <Spinner />
          ) : tab === "transactions" ? (
            transactions.length === 0 ? (
              <EmptyState title="Chưa có giao dịch" description="Nạp tiền để bắt đầu mua sắm." />
            ) : (
              <ul className="divide-y divide-white/5">
                {transactions.map((tx) => (
                  <li key={tx.id} className="flex items-center gap-3 py-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl",
                        tx.amount >= 0 ? "bg-mint/10 text-mint" : "bg-rose-500/10 text-rose-300"
                      )}
                    >
                      {tx.amount >= 0 ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">{TX_LABEL[tx.type] ?? tx.type}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {formatDate(tx.created_at)} {tx.reference ? `• ${tx.reference}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={cn("text-sm font-bold", tx.amount >= 0 ? "text-mint" : "text-rose-300")}>
                        {tx.amount >= 0 ? "+" : ""}
                        {vnd(tx.amount)}
                      </p>
                      <p className="text-[10px] text-slate-500">Số dư {vnd(tx.balance_after)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : deposits.length === 0 ? (
            <EmptyState title="Chưa có yêu cầu nạp" description="Tạo yêu cầu nạp ở cột bên trái." />
          ) : (
            <ul className="divide-y divide-white/5">
              {deposits.map((deposit) => (
                <li key={deposit.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{vnd(deposit.amount)}</p>
                    <p className="text-[11px] text-slate-500">
                      {methodLabel[deposit.method]} • {formatDate(deposit.created_at)}
                    </p>
                    {deposit.admin_note && (
                      <p className="mt-0.5 text-[11px] text-slate-400">Ghi chú: {deposit.admin_note}</p>
                    )}
                  </div>
                  <Badge
                    tone={
                      deposit.status === "approved" ? "mint" : deposit.status === "rejected" ? "rose" : "gold"
                    }
                  >
                    {depositStatusLabel[deposit.status]}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
