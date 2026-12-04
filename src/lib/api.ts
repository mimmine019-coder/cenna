import { supabase } from "./supabase";
import type {
  Banner,
  DepositMethod,
  DepositRequest,
  GameKey,
  Order,
  Product,
  ProductType,
  Profile,
  SiteSetting,
  Wallet,
  WalletTransaction,
} from "./types";

const MESSAGES: Record<string, string> = {
  AUTH_REQUIRED: "Vui lòng đăng nhập để tiếp tục.",
  EMPTY_CART: "Giỏ hàng đang trống.",
  PRODUCT_UNAVAILABLE: "Sản phẩm không còn được bán.",
  OUT_OF_STOCK: "Sản phẩm đã hết hàng.",
  INVALID_QUANTITY: "Số lượng không hợp lệ (tối đa 20).",
  INVALID_VOUCHER: "Mã giảm giá không hợp lệ hoặc đã hết lượt.",
  VOUCHER_MIN_ORDER: "Đơn hàng chưa đạt giá trị tối thiểu của mã.",
  INSUFFICIENT_BALANCE: "Số dư ví không đủ. Vui lòng nạp thêm.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  INVALID_AMOUNT: "Số tiền không hợp lệ.",
  INVALID_METHOD: "Phương thức nạp tiền không hợp lệ.",
  NOT_FOUND: "Không tìm thấy dữ liệu.",
  ALREADY_REVIEWED: "Yêu cầu này đã được xử lý.",
  CANNOT_DEMOTE_SELF: "Bạn không thể tự hạ quyền của mình.",
};

export function errorMessage(err: unknown): string {
  const raw =
    typeof err === "string"
      ? err
      : ((err as { message?: string } | null)?.message ?? "");
  for (const key of Object.keys(MESSAGES)) {
    if (raw.includes(key)) return MESSAGES[key];
  }
  if (raw.toLowerCase().includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không đúng.";
  }
  if (raw.toLowerCase().includes("already registered")) {
    return "Email này đã được đăng ký.";
  }
  return raw || "Có lỗi xảy ra, vui lòng thử lại.";
}

export async function listProducts(
  opts: {
    type?: ProductType;
    game?: GameKey;
    sale?: boolean;
    featured?: boolean;
    limit?: number;
  } = {}
): Promise<Product[]> {
  let query = supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (opts.type) query = query.eq("type", opts.type);
  if (opts.game) query = query.eq("game", opts.game);
  if (opts.featured) query = query.eq("is_featured", true);
  if (opts.sale) {
    query = query
      .not("sale_price", "is", null)
      .gt("sale_ends_at", new Date().toISOString());
  }
  if (opts.limit) query = query.limit(opts.limit);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return (data as Product) ?? null;
}

export async function getStockMap(): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc("product_stock_map");
  if (error) throw error;
  const map: Record<string, number> = {};
  for (const row of (data ?? []) as { product_id: string; stock: number }[]) {
    map[row.product_id] = row.stock;
  }
  return map;
}

export async function getProductStock(productId: string): Promise<number> {
  const { data, error } = await supabase.rpc("product_stock", { p_product_id: productId });
  if (error) throw error;
  return Number(data) || 0;
}

export async function getBanners(): Promise<Banner[]> {
  const { data, error } = await supabase
    .from("banners")
    .select("*")
    .eq("is_active", true)
    .order("sort", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Banner[];
}

export async function getSettings(): Promise<Record<string, unknown>> {
  const { data, error } = await supabase.from("site_settings").select("*");
  if (error) throw error;
  const map: Record<string, unknown> = {};
  for (const row of (data ?? []) as SiteSetting[]) map[row.key] = row.value;
  return map;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

export async function getMyWallet(userId: string): Promise<Wallet | null> {
  const { data, error } = await supabase
    .from("wallets")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as Wallet) ?? null;
}

export async function getMyTransactions(): Promise<WalletTransaction[]> {
  const { data, error } = await supabase
    .from("wallet_transactions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as WalletTransaction[];
}

export async function getMyDeposits(): Promise<DepositRequest[]> {
  const { data, error } = await supabase
    .from("deposit_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as DepositRequest[];
}

export async function getMyOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*, items:order_items(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await supabase
    .from("orders")
    .select("*, items:order_items(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as Order) ?? null;
}

export async function createDeposit(
  amount: number,
  method: DepositMethod,
  reference: string
): Promise<string> {
  const { data, error } = await supabase.rpc("request_deposit", {
    p_amount: amount,
    p_method: method,
    p_reference: reference || null,
  });
  if (error) throw error;
  return data as string;
}

export async function placeOrder(
  items: { product_id: string; quantity: number }[],
  voucherCode: string | null,
  note: string | null
): Promise<string> {
  const { data, error } = await supabase.rpc("place_order", {
    p_items: items,
    p_voucher_code: voucherCode,
    p_note: note,
  });
  if (error) throw error;
  return data as string;
}

export async function checkVoucher(
  code: string,
  subtotal: number
): Promise<{ valid: boolean; message?: string; discount?: number; code?: string }> {
  const { data, error } = await supabase.rpc("validate_voucher", {
    p_code: code,
    p_subtotal: subtotal,
  });
  if (error) throw error;
  return data as { valid: boolean; message?: string; discount?: number; code?: string };
}

export async function uploadProductImage(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `catalog/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("products").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("products").getPublicUrl(path);
  return data.publicUrl;
}
