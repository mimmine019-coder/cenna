import type { Product } from "./types";

export const vnd = (amount: number | null | undefined) =>
  `${new Intl.NumberFormat("vi-VN").format(Math.round(Number(amount) || 0))}₫`;

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDay = (iso: string | null | undefined) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export const isOnSale = (p: Pick<Product, "sale_price" | "sale_ends_at">) =>
  p.sale_price != null && (!p.sale_ends_at || new Date(p.sale_ends_at).getTime() > Date.now());

export const effectivePrice = (p: Pick<Product, "price" | "sale_price" | "sale_ends_at">) =>
  isOnSale(p) ? (p.sale_price as number) : p.price;

export const discountPercent = (p: Pick<Product, "price" | "sale_price" | "sale_ends_at">) => {
  if (!isOnSale(p) || !p.sale_price || p.price <= 0) return 0;
  return Math.round((1 - p.sale_price / p.price) * 100);
};

export const timeLeft = (iso: string | null | undefined) => {
  if (!iso) return "";
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Đã kết thúc";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (d > 0) return `${d} ngày ${h} giờ`;
  if (h > 0) return `${h} giờ ${m} phút`;
  return `${m} phút`;
};

export const gameLabel: Record<string, string> = {
  freefire: "Free Fire",
  roblox: "Roblox",
  other: "Khác",
};

export const typeLabel: Record<string, string> = {
  account: "ACC game",
  currency: "KC / Robux",
  combo: "Combo",
};

export const orderStatusLabel: Record<string, string> = {
  pending: "Chờ xử lý",
  paid: "Đã thanh toán",
  delivered: "Đã giao",
  cancelled: "Đã huỷ",
  refunded: "Đã hoàn tiền",
};

export const depositStatusLabel: Record<string, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
};

export const methodLabel: Record<string, string> = {
  vietqr: "VietQR",
  momo: "MoMo",
  zalopay: "ZaloPay",
  bank: "Chuyển khoản",
};
