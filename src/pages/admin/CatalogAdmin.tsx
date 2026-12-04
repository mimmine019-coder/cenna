import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload, Zap } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errorMessage, uploadProductImage } from "../../lib/api";
import type { GameKey, Product, ProductType, ProductUnit, StockMode } from "../../lib/types";
import { effectivePrice, formatDate, isOnSale, vnd } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { Badge, Button, Card, Field, Input, Modal, Select, Spinner, Textarea } from "../../components/ui";
import { Section, TableWrap, Td, Th, slugify, toLocalInput } from "./shared";

const EMPTY_FORM = {
  id: undefined as string | undefined,
  name: "",
  slug: "",
  description: "",
  type: "account" as ProductType,
  game: "freefire" as GameKey,
  price: "",
  sale_price: "",
  sale_ends_at: "",
  image_url: "",
  is_active: true,
  is_featured: false,
  stock_mode: "quantity" as StockMode,
  stock_quantity: "0",
};

type FormState = typeof EMPTY_FORM;

export function ProductsAdmin() {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast(errorMessage(error), "error");
    setProducts((data ?? []) as Product[]);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      type: product.type,
      game: product.game,
      price: String(product.price),
      sale_price: product.sale_price != null ? String(product.sale_price) : "",
      sale_ends_at: toLocalInput(product.sale_ends_at),
      image_url: product.image_url ?? "",
      is_active: product.is_active,
      is_featured: product.is_featured,
      stock_mode: product.stock_mode,
      stock_quantity: String(product.stock_quantity),
    });
    setOpen(true);
  };

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const pickImage = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadProductImage(file);
      update("image_url", url);
      toast("Đã tải ảnh lên Supabase Storage", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast("Vui lòng nhập tên sản phẩm.", "error");
      return;
    }
    const payload = {
      name: form.name.trim(),
      slug: (form.slug.trim() || slugify(form.name)).trim(),
      description: form.description,
      type: form.type,
      game: form.game,
      price: Number(form.price) || 0,
      sale_price: form.sale_price ? Number(form.sale_price) : null,
      sale_ends_at: form.sale_ends_at ? new Date(form.sale_ends_at).toISOString() : null,
      image_url: form.image_url || null,
      is_active: form.is_active,
      is_featured: form.is_featured,
      stock_mode: form.stock_mode,
      stock_quantity: Number(form.stock_quantity) || 0,
    };

    setSaving(true);
    try {
      const { error } = form.id
        ? await supabase.from("products").update(payload).eq("id", form.id)
        : await supabase.from("products").insert(payload);
      if (error) throw error;
      toast(form.id ? "Đã cập nhật sản phẩm" : "Đã tạo sản phẩm", "success");
      setOpen(false);
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (product: Product) => {
    const { error } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    await load();
  };

  if (loading) return <Spinner label="Đang tải sản phẩm..." />;

  return (
    <Section
      title="Quản lý sản phẩm"
      description="Tạo, sửa và ẩn/hiện sản phẩm. Ẩn sản phẩm thay vì xoá để giữ lịch sử đơn hàng."
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus size={14} /> Thêm sản phẩm
        </Button>
      }
    >
      <TableWrap>
        <thead>
          <tr>
            <Th>Sản phẩm</Th>
            <Th>Loại</Th>
            <Th>Giá</Th>
            <Th>Tồn</Th>
            <Th>Trạng thái</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <Td>
                <div className="flex items-center gap-2.5">
                  <img
                    src={product.image_url || "/products/combo.svg"}
                    alt=""
                    className="h-10 w-12 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="max-w-56 truncate font-semibold text-white">{product.name}</p>
                    <p className="text-[11px] text-slate-500">{product.slug}</p>
                  </div>
                </div>
              </Td>
              <Td className="text-xs">
                {product.type} • {product.game}
              </Td>
              <Td>
                <p className="font-semibold text-neon">{vnd(effectivePrice(product))}</p>
                {isOnSale(product) && <p className="text-[10px] text-slate-500 line-through">{vnd(product.price)}</p>}
              </Td>
              <Td className="text-xs">
                {product.stock_mode === "unit" ? "Theo ACC" : product.stock_quantity}
              </Td>
              <Td>
                <div className="flex flex-col gap-1">
                  <Badge tone={product.is_active ? "mint" : "neutral"}>
                    {product.is_active ? "Đang bán" : "Đã ẩn"}
                  </Badge>
                  {product.is_featured && <Badge tone="violet">Nổi bật</Badge>}
                </div>
              </Td>
              <Td>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(product)}>
                    <Pencil size={13} /> Sửa
                  </Button>
                  <Button size="sm" variant={product.is_active ? "danger" : "outline"} onClick={() => toggleActive(product)}>
                    {product.is_active ? "Ẩn" : "Hiện"}
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? "Sửa sản phẩm" : "Thêm sản phẩm"}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Huỷ
            </Button>
            <Button onClick={save} loading={saving}>
              Lưu sản phẩm
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tên sản phẩm" className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="ACC Free Fire ..." />
          </Field>

          <Field label="Slug" hint="Để trống sẽ tự tạo từ tên.">
            <Input value={form.slug} onChange={(e) => update("slug", e.target.value)} placeholder="ff-acc-500" />
          </Field>

          <Field label="Loại">
            <Select value={form.type} onChange={(e) => update("type", e.target.value as ProductType)}>
              <option value="account">ACC game</option>
              <option value="currency">KC / Robux</option>
              <option value="combo">Combo</option>
            </Select>
          </Field>

          <Field label="Game">
            <Select value={form.game} onChange={(e) => update("game", e.target.value as GameKey)}>
              <option value="freefire">Free Fire</option>
              <option value="roblox">Roblox</option>
              <option value="other">Khác</option>
            </Select>
          </Field>

          <Field label="Kiểu tồn kho">
            <Select value={form.stock_mode} onChange={(e) => update("stock_mode", e.target.value as StockMode)}>
              <option value="quantity">Theo số lượng (KC / combo)</option>
              <option value="unit">Theo từng ACC (giao tài khoản)</option>
            </Select>
          </Field>

          <Field label="Giá (VND)">
            <Input type="number" min={0} value={form.price} onChange={(e) => update("price", e.target.value)} />
          </Field>

          <Field label="Giá sale (VND)" hint="Để trống nếu không sale.">
            <Input type="number" min={0} value={form.sale_price} onChange={(e) => update("sale_price", e.target.value)} />
          </Field>

          <Field label="Sale kết thúc lúc">
            <Input
              type="datetime-local"
              value={form.sale_ends_at}
              onChange={(e) => update("sale_ends_at", e.target.value)}
            />
          </Field>

          <Field label="Số lượng tồn" hint="Chỉ dùng cho kiểu số lượng.">
            <Input
              type="number"
              min={0}
              value={form.stock_quantity}
              onChange={(e) => update("stock_quantity", e.target.value)}
            />
          </Field>

          <Field label="Ảnh sản phẩm" className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-3">
              {form.image_url && (
                <img src={form.image_url} alt="" className="h-16 w-20 rounded-xl object-cover" />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">
                {uploading ? <Loader2 /> : <Upload size={14} />}
                Tải ảnh lên
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => pickImage(e.target.files?.[0] ?? null)}
                />
              </label>
              <Input
                value={form.image_url}
                onChange={(e) => update("image_url", e.target.value)}
                placeholder="Hoặc dán URL ảnh"
                className="flex-1"
              />
            </div>
          </Field>

          <Field label="Mô tả" className="sm:col-span-2">
            <Textarea value={form.description} onChange={(e) => update("description", e.target.value)} />
          </Field>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => update("is_active", e.target.checked)}
              className="h-4 w-4 accent-cyan-400"
            />
            Đang bán
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => update("is_featured", e.target.checked)}
              className="h-4 w-4 accent-fuchsia-400"
            />
            Sản phẩm nổi bật
          </label>
        </div>
      </Modal>
    </Section>
  );
}

function Loader2() {
  return <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />;
}

export function UnitsAdmin() {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState("");
  const [units, setUnits] = useState<ProductUnit[]>([]);
  const [form, setForm] = useState({ username: "", password: "", note: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("stock_mode", "unit")
        .order("name");
      if (error) toast(errorMessage(error), "error");
      const list = (data ?? []) as Product[];
      setProducts(list);
      setSelected(list[0]?.id ?? "");
      setLoading(false);
    })();
  }, [toast]);

  const loadUnits = useCallback(async () => {
    if (!selected) return;
    const { data, error } = await supabase
      .from("product_units")
      .select("*")
      .eq("product_id", selected)
      .order("created_at", { ascending: false });
    if (error) toast(errorMessage(error), "error");
    setUnits((data ?? []) as ProductUnit[]);
  }, [selected, toast]);

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  const addUnit = async () => {
    if (!selected) return;
    if (!form.username.trim() || !form.password.trim()) {
      toast("Nhập tài khoản và mật khẩu.", "error");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from("product_units").insert({
        product_id: selected,
        username: form.username.trim(),
        password: form.password.trim(),
        note: form.note.trim() || null,
      });
      if (error) throw error;
      toast("Đã thêm ACC vào kho", "success");
      setForm({ username: "", password: "", note: "" });
      await loadUnits();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const removeUnit = async (unit: ProductUnit) => {
    if (unit.status === "sold") {
      toast("ACC đã bán không thể xoá.", "error");
      return;
    }
    if (!window.confirm(`Xoá ACC ${unit.username} khỏi kho?`)) return;
    const { error } = await supabase.from("product_units").delete().eq("id", unit.id);
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    await loadUnits();
  };

  if (loading) return <Spinner label="Đang tải kho ACC..." />;

  const available = units.filter((u) => u.status === "available").length;

  return (
    <Section
      title="Kho ACC game"
      description="Mỗi ACC là một dòng thông tin đăng nhập. ACC đã bán được gắn với đơn hàng và không thể xoá."
    >
      <Card className="grid gap-3 p-4 sm:grid-cols-3">
        <Field label="Sản phẩm ACC" className="sm:col-span-1">
          <Select value={selected} onChange={(e) => setSelected(e.target.value)}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {products.length === 0 && <option value="">Chưa có sản phẩm kiểu ACC</option>}
          </Select>
        </Field>
        <Field label="Tài khoản">
          <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </Field>
        <Field label="Mật khẩu">
          <Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Ghi chú" className="sm:col-span-2">
          <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="VD: đổi mật khẩu ngay" />
        </Field>
        <div className="flex items-end">
          <Button className="w-full" onClick={addUnit} loading={saving}>
            <Plus size={14} /> Thêm ACC
          </Button>
        </div>
      </Card>

      <p className="text-xs text-slate-400">
        Kho hiện tại: <span className="font-bold text-mint">{available}</span> ACC sẵn sàng / {units.length} tổng.
      </p>

      <TableWrap>
        <thead>
          <tr>
            <Th>Tài khoản</Th>
            <Th>Mật khẩu</Th>
            <Th>Ghi chú</Th>
            <Th>Trạng thái</Th>
            <Th>Ngày nhập</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {units.map((unit) => (
            <tr key={unit.id}>
              <Td className="font-mono text-xs text-white">{unit.username}</Td>
              <Td className="font-mono text-xs">{unit.password}</Td>
              <Td className="text-xs">{unit.note ?? "—"}</Td>
              <Td>
                <Badge tone={unit.status === "available" ? "mint" : "neutral"}>
                  {unit.status === "available" ? "Sẵn sàng" : "Đã bán"}
                </Badge>
              </Td>
              <Td className="text-xs text-slate-500">{formatDate(unit.created_at)}</Td>
              <Td>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={unit.status === "sold"}
                  onClick={() => removeUnit(unit)}
                >
                  <Trash2 size={13} />
                </Button>
              </Td>
            </tr>
          ))}
          {units.length === 0 && (
            <tr>
              <Td className="text-slate-500">Chưa có ACC nào cho sản phẩm này.</Td>
            </tr>
          )}
        </tbody>
      </TableWrap>
    </Section>
  );
}

export function FlashAdmin() {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | null>(null);
  const [salePrice, setSalePrice] = useState("");
  const [saleEnds, setSaleEnds] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("products").select("*").order("name");
    if (error) toast(errorMessage(error), "error");
    setProducts((data ?? []) as Product[]);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openEditor = (product: Product) => {
    setEditing(product);
    setSalePrice(product.sale_price != null ? String(product.sale_price) : "");
    setSaleEnds(toLocalInput(product.sale_ends_at));
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("products")
        .update({
          sale_price: salePrice ? Number(salePrice) : null,
          sale_ends_at: saleEnds ? new Date(saleEnds).toISOString() : null,
        })
        .eq("id", editing.id);
      if (error) throw error;
      toast("Đã cập nhật flash sale", "success");
      setEditing(null);
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const endSale = async (product: Product) => {
    const { error } = await supabase
      .from("products")
      .update({ sale_price: null, sale_ends_at: null })
      .eq("id", product.id);
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    await load();
  };

  if (loading) return <Spinner label="Đang tải flash sale..." />;

  return (
    <Section
      title="Flash sale"
      description="Đặt giá sale và thời gian kết thúc. Giá sale được máy chủ áp dụng khi đặt hàng."
    >
      <TableWrap>
        <thead>
          <tr>
            <Th>Sản phẩm</Th>
            <Th>Giá gốc</Th>
            <Th>Giá sale</Th>
            <Th>Kết thúc</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <Td className="font-semibold text-white">{product.name}</Td>
              <Td>{vnd(product.price)}</Td>
              <Td>
                {isOnSale(product) ? (
                  <span className="font-semibold text-gold">{vnd(product.sale_price ?? 0)}</span>
                ) : product.sale_price != null ? (
                  <span className="text-slate-500">Đã kết thúc ({vnd(product.sale_price)})</span>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </Td>
              <Td className="text-xs text-slate-500">{product.sale_ends_at ? formatDate(product.sale_ends_at) : "—"}</Td>
              <Td>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => openEditor(product)}>
                    <Zap size={13} /> Đặt sale
                  </Button>
                  {product.sale_price != null && (
                    <Button size="sm" variant="danger" onClick={() => endSale(product)}>
                      Kết thúc
                    </Button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Flash sale: ${editing?.name ?? ""}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Huỷ
            </Button>
            <Button onClick={save} loading={saving}>
              Lưu
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Giá sale (VND)" hint="Để trống để tắt sale.">
            <Input type="number" min={0} value={salePrice} onChange={(e) => setSalePrice(e.target.value)} />
          </Field>
          <Field label="Kết thúc lúc" hint="Để trống = không giới hạn thời gian.">
            <Input type="datetime-local" value={saleEnds} onChange={(e) => setSaleEnds(e.target.value)} />
          </Field>
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ImagePlus size={12} /> Giá gốc: {editing ? vnd(editing.price) : "—"}
          </p>
        </div>
      </Modal>
    </Section>
  );
}
