export type UserRole = "user" | "admin";
export type ProductType = "account" | "currency" | "combo";
export type GameKey = "freefire" | "roblox" | "other";
export type StockMode = "unit" | "quantity";
export type OrderStatus = "pending" | "paid" | "delivered" | "cancelled" | "refunded";
export type ItemStatus = "pending" | "delivered";
export type TxType = "deposit" | "purchase" | "refund" | "adjustment";
export type DepositStatus = "pending" | "approved" | "rejected";
export type DepositMethod = "vietqr" | "momo" | "zalopay" | "bank";

export interface Profile {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
}

export interface Wallet {
  user_id: string;
  available: number;
  pending: number;
  updated_at: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  type: ProductType;
  game: GameKey;
  price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  image_url: string | null;
  is_active: boolean;
  is_featured: boolean;
  stock_mode: StockMode;
  stock_quantity: number;
  created_at: string;
  updated_at: string;
}

export interface ProductUnit {
  id: string;
  product_id: string;
  username: string;
  password: string;
  note: string | null;
  status: "available" | "sold";
  order_id: string | null;
  sold_at: string | null;
  created_at: string;
}

export interface OrderCredential {
  username: string;
  password: string;
  note: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_type: ProductType;
  game: GameKey;
  unit_price: number;
  quantity: number;
  credentials: OrderCredential[] | null;
  status: ItemStatus;
  created_at: string;
}

export interface Order {
  id: string;
  code: string;
  user_id: string;
  subtotal: number;
  discount: number;
  total: number;
  voucher_code: string | null;
  status: OrderStatus;
  note: string | null;
  created_at: string;
  paid_at: string | null;
  delivered_at: string | null;
  items?: OrderItem[];
  profile?: Pick<Profile, "username" | "email"> | null;
}

export interface WalletTransaction {
  id: string;
  user_id: string;
  type: TxType;
  amount: number;
  balance_after: number;
  reference: string | null;
  note: string | null;
  created_at: string;
}

export interface DepositRequest {
  id: string;
  user_id: string;
  amount: number;
  method: DepositMethod;
  reference: string | null;
  status: DepositStatus;
  admin_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  profile?: Pick<Profile, "username" | "email"> | null;
}

export interface Voucher {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  value: number;
  min_order: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  link_url: string | null;
  sort: number;
  is_active: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
  profile?: Pick<Profile, "username"> | null;
}

export interface SiteSetting {
  key: string;
  value: unknown;
  updated_at: string;
}
