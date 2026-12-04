import { Fragment, useCallback, useEffect, useState } from "react";
import { Banknote, Check, ChevronDown, Search, ShieldCheck, Wallet as WalletIcon, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errorMessage } from "../../lib/api";
import type { DepositRequest, Order, OrderStatus, Profile, UserRole, Wallet } from "../../lib/types";
import { depositStatusLabel, formatDate, methodLabel, orderStatusLabel, vnd } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { Badge, Button, Card, Field, Input, Modal, Select, Spinner } from "../../components/ui";
import { Section, TableWrap, Td, Th } from "./shared";

export function OrdersAdmin() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    let query = supabase
      .from("orders")
      .select("*, items:order_items(*), profile:profiles(username,email)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (filter !== "all") query = query.eq("status", filter);

    const { data, error } = await query;
    if (error) toast(errorMessage(error), "error");
    setOrders((data ?? []) as Order[]);
    setLoading(false);
  }, [filter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const markDelivered = async (itemId: string) => {
    const { error } = await supabase.rpc("admin_mark_item_delivered", { p_item_id: itemId });
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    toast("Đã đánh dấu giao hàng", "success");
    await load();
  };

  if (loading) return <Spinner label="Đang tải đơn hàng..." />;

  return (
    <Section
      title="Quản lý đơn hàng"
      description="ACC được giao tự động khi thanh toán. KC, Robux và combo cần admin xác nhận giao."
      actions={
        <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="h-9 w-40 py-0 text-xs">
          <option value="all">Tất cả trạng thái</option>
          <option value="paid">Đã thanh toán</option>
          <option value="delivered">Đã giao</option>
          <option value="cancelled">Đã huỷ</option>
        </Select>
      }
    >
      <TableWrap>
        <thead>
          <tr>
            <Th>Mã đơn</Th>
            <Th>Khách</Th>
            <Th>Tổng</Th>
            <Th>Trạng thái</Th>
            <Th>Thời gian</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const open = openId === order.id;
            const pending = order.items?.filter((item) => item.status === "pending") ?? [];
            return (
              <Fragment key={order.id}>
                <tr>
                  <Td className="font-semibold text-white">{order.code}</Td>
                  <Td>
                    <p className="text-xs text-white">{order.profile?.username ?? "—"}</p>
                    <p className="text-[10px] text-slate-500">{order.profile?.email ?? ""}</p>
                  </Td>
                  <Td className="font-semibold text-neon">{vnd(order.total)}</Td>
                  <Td>
                    <Badge tone={order.status === "delivered" ? "mint" : order.status === "paid" ? "gold" : "neutral"}>
                      {orderStatusLabel[order.status]}
                    </Badge>
                  </Td>
                  <Td className="text-xs text-slate-500">{formatDate(order.created_at)}</Td>
                  <Td>
                    <Button size="sm" variant="ghost" onClick={() => setOpenId(open ? null : order.id)}>
                      Chi tiết
                      <ChevronDown size={13} className={open ? "rotate-180 transition" : "transition"} />
                    </Button>
                  </Td>
                </tr>
                {open && (
                  <tr>
                    <Td className="bg-white/[0.02]">
                      <div className="space-y-2 py-1">
                        {order.note && (
                          <p className="text-xs text-slate-400">
                            Ghi chú khách: <span className="text-white">{order.note}</span>
                          </p>
                        )}
                        {order.items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white">{item.product_name}</p>
                              <p className="text-[11px] text-slate-500">
                                {vnd(item.unit_price)} × {item.quantity} • {item.status === "delivered" ? "đã giao" : "chờ giao"}
                              </p>
                              {item.credentials?.map((credential, index) => (
                                <p key={index} className="mt-1 font-mono text-[11px] text-slate-300">
                                  {credential.username} / {credential.password}
                                </p>
                              ))}
                            </div>
                            {item.status === "pending" && (
                              <Button size="sm" variant="outline" onClick={() => markDelivered(item.id)}>
                                <Check size={13} /> Đánh dấu đã giao
                              </Button>
                            )}
                          </div>
                        ))}
                        {pending.length === 0 && (
                          <p className="text-[11px] text-mint">Tất cả sản phẩm trong đơn đã được giao.</p>
                        )}
                      </div>
                    </Td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {orders.length === 0 && (
            <tr>
              <Td className="text-slate-500">Không có đơn hàng phù hợp.</Td>
            </tr>
          )}
        </tbody>
      </TableWrap>
    </Section>
  );
}

export function DepositsAdmin() {
  const { toast } = useToast();
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    let query = supabase
      .from("deposit_requests")
      .select("*, profile:profiles!deposit_requests_user_id_fkey(username,email)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (filter === "pending") query = query.eq("status", "pending");

    const { data, error } = await query;
    if (error) toast(errorMessage(error), "error");
    setDeposits((data ?? []) as DepositRequest[]);
    setLoading(false);
  }, [filter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const review = async (deposit: DepositRequest, approve: boolean) => {
    const note = approve ? "" : "Không đối chiếu được giao dịch";

    setBusyId(deposit.id);
    try {
      const { error } = await supabase.rpc("admin_review_deposit", {
        p_id: deposit.id,
        p_approve: approve,
        p_note: note || null,
      });
      if (error) throw error;
      toast(approve ? "Đã duyệt và cộng số dư" : "Đã từ chối yêu cầu", "success");
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusyId("");
    }
  };

  if (loading) return <Spinner label="Đang tải yêu cầu nạp..." />;

  return (
    <Section
      title="Duyệt nạp tiền"
      description="Số dư chỉ được cộng qua hàm máy chủ khi bạn duyệt yêu cầu."
      actions={
        <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="h-9 w-40 py-0 text-xs">
          <option value="pending">Chờ duyệt</option>
          <option value="all">Tất cả</option>
        </Select>
      }
    >
      <TableWrap>
        <thead>
          <tr>
            <Th>Khách</Th>
            <Th>Số tiền</Th>
            <Th>Phương thức</Th>
            <Th>Nội dung</Th>
            <Th>Trạng thái</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {deposits.map((deposit) => (
            <tr key={deposit.id}>
              <Td>
                <p className="text-xs text-white">{deposit.profile?.username ?? "—"}</p>
                <p className="text-[10px] text-slate-500">{deposit.profile?.email ?? ""}</p>
                <p className="text-[10px] text-slate-500">{formatDate(deposit.created_at)}</p>
              </Td>
              <Td className="font-semibold text-gold">{vnd(deposit.amount)}</Td>
              <Td className="text-xs">{methodLabel[deposit.method]}</Td>
              <Td className="max-w-40 truncate text-xs">{deposit.reference ?? "—"}</Td>
              <Td>
                <Badge tone={deposit.status === "approved" ? "mint" : deposit.status === "rejected" ? "rose" : "gold"}>
                  {depositStatusLabel[deposit.status]}
                </Badge>
                {deposit.admin_note && <p className="mt-1 max-w-40 text-[10px] text-slate-500">{deposit.admin_note}</p>}
              </Td>
              <Td>
                {deposit.status === "pending" && (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="neon" loading={busyId === deposit.id} onClick={() => review(deposit, true)}>
                      <Check size={13} /> Duyệt
                    </Button>
                    <Button size="sm" variant="danger" disabled={busyId === deposit.id} onClick={() => review(deposit, false)}>
                      <X size={13} /> Từ chối
                    </Button>
                  </div>
                )}
              </Td>
            </tr>
          ))}
          {deposits.length === 0 && (
            <tr>
              <Td className="text-slate-500">Không có yêu cầu nạp tiền.</Td>
            </tr>
          )}
        </tbody>
      </TableWrap>
    </Section>
  );
}

type AdminUser = Profile & { wallets?: Wallet | Wallet[] | null };

export function UsersAdmin() {
  const { toast } = useToast();
  const { refreshWallet } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*, wallets(*)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) toast(errorMessage(error), "error");
    setUsers((data ?? []) as AdminUser[]);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const walletOf = (user: AdminUser): Wallet | null => {
    if (!user.wallets) return null;
    return Array.isArray(user.wallets) ? user.wallets[0] ?? null : user.wallets;
  };

  const changeRole = async (user: AdminUser, role: UserRole) => {
    const { error } = await supabase.rpc("admin_set_role", { p_user: user.id, p_role: role });
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    toast(`Đã đổi quyền ${user.email} thành ${role}`, "success");
    await load();
  };

  const adjust = async () => {
    if (!target) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value === 0) {
      toast("Nhập số tiền điều chỉnh (có thể âm).", "error");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.rpc("admin_adjust_wallet", {
        p_user: target.id,
        p_amount: Math.round(value),
        p_note: note || null,
      });
      if (error) throw error;
      toast("Đã điều chỉnh số dư", "success");
      setTarget(null);
      setAmount("");
      setNote("");
      await Promise.all([load(), refreshWallet()]);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Đang tải người dùng..." />;

  const visible = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return u.email.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
  });

  return (
    <Section title="Người dùng & ví" description="Phân quyền admin và điều chỉnh số dư có ghi nhật ký.">
      <div className="relative max-w-sm">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm email hoặc tên..." className="pl-9" />
      </div>

      <TableWrap>
        <thead>
          <tr>
            <Th>Người dùng</Th>
            <Th>Số dư</Th>
            <Th>Quyền</Th>
            <Th>Tham gia</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {visible.map((user) => {
            const wallet = walletOf(user);
            return (
              <tr key={user.id}>
                <Td>
                  <p className="text-xs font-semibold text-white">{user.username}</p>
                  <p className="text-[10px] text-slate-500">{user.email}</p>
                </Td>
                <Td className="font-semibold text-mint">{vnd(wallet?.available ?? 0)}</Td>
                <Td>
                  <Select
                    value={user.role}
                    onChange={(e) => changeRole(user, e.target.value as UserRole)}
                    className="h-8 w-28 py-0 text-xs"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </Select>
                </Td>
                <Td className="text-xs text-slate-500">{formatDate(user.created_at)}</Td>
                <Td>
                  <Button size="sm" variant="ghost" onClick={() => setTarget(user)}>
                    <WalletIcon size={13} /> Điều chỉnh
                  </Button>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </TableWrap>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={`Điều chỉnh ví: ${target?.username ?? ""}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTarget(null)}>
              Huỷ
            </Button>
            <Button onClick={adjust} loading={saving}>
              Lưu điều chỉnh
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <p className="text-slate-400">Số dư hiện tại</p>
            <p className="text-lg font-bold text-mint">{vnd(walletOf(target ?? ({} as AdminUser))?.available ?? 0)}</p>
          </div>
          <Field label="Số tiền điều chỉnh" hint="Số dương để cộng, số âm để trừ.">
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100000" />
          </Field>
          <Field label="Lý do" hint="Ghi vào nhật ký hoạt động.">
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bù lỗi đơn hàng..." />
          </Field>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Banknote size={12} /> Giao dịch được ghi nhận trong lịch sử ví của người dùng.
          </p>
        </div>
      </Modal>

      <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck size={12} /> Chỉ tài khoản có role = admin mới gọi được các hàm này; RLS chặn mọi thao tác khác.
      </p>
    </Section>
  );
}
