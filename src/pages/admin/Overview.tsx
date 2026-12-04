import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Banknote, Package, ReceiptText, TrendingUp, Users } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errorMessage } from "../../lib/api";
import type { ActivityLog, Order } from "../../lib/types";
import { formatDate, orderStatusLabel, vnd } from "../../lib/format";
import { Badge, Card, Spinner, StatCard } from "../../components/ui";
import { Section, TableWrap, Td, Th } from "./shared";

interface Stats {
  users: number;
  products: number;
  orders: number;
  revenue: number;
  pendingDeposits: number;
}

export default function Overview() {
  const [stats, setStats] = useState<Stats>({ users: 0, products: 0, orders: 0, revenue: 0, pendingDeposits: 0 });
  const [recent, setRecent] = useState<Order[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [usersRes, productsRes, ordersRes, depositsRes, recentRes, logsRes] = await Promise.all([
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("orders").select("total,status"),
          supabase
            .from("deposit_requests")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
          supabase
            .from("orders")
            .select("*, profile:profiles(username,email)")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("activity_logs")
            .select("*, profile:profiles(username)")
            .order("created_at", { ascending: false })
            .limit(6),
        ]);

        if (!alive) return;

        const orders = (ordersRes.data ?? []) as { total: number; status: string }[];
        const revenue = orders
          .filter((o) => o.status === "paid" || o.status === "delivered")
          .reduce((sum, o) => sum + Number(o.total), 0);

        setStats({
          users: usersRes.count ?? 0,
          products: productsRes.count ?? 0,
          orders: orders.length,
          revenue,
          pendingDeposits: depositsRes.count ?? 0,
        });
        setRecent((recentRes.data ?? []) as Order[]);
        setLogs((logsRes.data ?? []) as ActivityLog[]);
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

  if (loading) return <Spinner label="Đang tải tổng quan..." />;
  if (error) return <Card className="border-rose-500/30 p-4 text-sm text-rose-200">{error}</Card>;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Người dùng" value={stats.users} icon={<Users size={16} />} tone="neon" />
        <StatCard label="Sản phẩm đang bán" value={stats.products} icon={<Package size={16} />} tone="violet" />
        <StatCard label="Đơn hàng" value={stats.orders} icon={<ReceiptText size={16} />} tone="mint" />
        <StatCard label="Doanh thu ví" value={vnd(stats.revenue)} icon={<TrendingUp size={16} />} tone="gold" />
      </div>

      {stats.pendingDeposits > 0 && (
        <Card className="flex items-center gap-3 border-gold/30 bg-gold/5 p-3 text-sm text-gold">
          <Banknote size={18} />
          Có {stats.pendingDeposits} yêu cầu nạp tiền đang chờ duyệt. Mở tab “Nạp tiền” để xử lý.
        </Card>
      )}

      <Section title="Đơn hàng mới nhất" description="5 đơn gần đây">
        <TableWrap>
          <thead>
            <tr>
              <Th>Mã đơn</Th>
              <Th>Khách</Th>
              <Th>Tổng</Th>
              <Th>Trạng thái</Th>
              <Th>Thời gian</Th>
            </tr>
          </thead>
          <tbody>
            {recent.map((order) => (
              <tr key={order.id}>
                <Td className="font-semibold text-white">{order.code}</Td>
                <Td>{order.profile?.username ?? "—"}</Td>
                <Td className="font-semibold text-neon">{vnd(order.total)}</Td>
                <Td>
                  <Badge tone={order.status === "delivered" ? "mint" : order.status === "paid" ? "gold" : "neutral"}>
                    {orderStatusLabel[order.status]}
                  </Badge>
                </Td>
                <Td className="text-xs text-slate-500">{formatDate(order.created_at)}</Td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr>
                <Td className="text-slate-500">Chưa có đơn hàng.</Td>
              </tr>
            )}
          </tbody>
        </TableWrap>
      </Section>

      <Section title="Nhật ký gần đây" description="Hoạt động mới nhất trên hệ thống">
        <Card className="divide-y divide-white/5 p-2">
          {logs.map((log) => (
            <div key={log.id} className="flex items-center justify-between gap-3 px-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{log.action}</p>
                <p className="text-[11px] text-slate-500">
                  {log.profile?.username ?? "Hệ thống"} • {formatDate(log.created_at)}
                </p>
              </div>
              {log.entity && <Badge tone="neutral">{log.entity}</Badge>}
            </div>
          ))}
          {logs.length === 0 && <p className="p-3 text-xs text-slate-500">Chưa có hoạt động.</p>}
        </Card>
        <Link to="/admin" className="text-xs font-semibold text-neon hover:underline">
          Xem toàn bộ nhật ký trong tab “Nhật ký”
        </Link>
      </Section>
    </div>
  );
}
