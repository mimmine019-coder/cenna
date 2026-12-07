import { useCallback, useEffect, useState } from "react";
import { ImagePlus, Pencil, Plus, Save, Ticket, Upload } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { errorMessage, uploadProductImage } from "../../lib/api";
import type { ActivityLog, Banner, Voucher } from "../../lib/types";
import { formatDate, vnd } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { Badge, Button, Card, Field, Input, Modal, Select, Spinner } from "../../components/ui";
import { Section, TableWrap, Td, Th, toLocalInput } from "./shared";

const EMPTY_VOUCHER = {
  id: undefined as string | undefined,
  code: "",
  discount_type: "percent" as "percent" | "fixed",
  value: "",
  min_order: "0",
  max_uses: "",
  starts_at: "",
  ends_at: "",
  is_active: true,
};

export function VouchersAdmin() {
  const { toast } = useToast();
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_VOUCHER);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("vouchers").select("*").order("created_at", { ascending: false });
    if (error) toast(errorMessage(error), "error");
    setVouchers((data ?? []) as Voucher[]);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!form.code.trim() || !Number(form.value)) {
      toast("Nhập mã và giá trị giảm.", "error");
      return;
    }
    const payload = {
      code: form.code.trim().toUpperCase(),
      discount_type: form.discount_type,
      value: Number(form.value),
      min_order: Number(form.min_order) || 0,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      is_active: form.is_active,
    };
    setSaving(true);
    try {
      const { error } = form.id
        ? await supabase.from("vouchers").update(payload).eq("id", form.id)
        : await supabase.from("vouchers").insert(payload);
      if (error) throw error;
      toast("Đã lưu voucher", "success");
      setOpen(false);
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (voucher: Voucher) => {
    const { error } = await supabase.from("vouchers").update({ is_active: !voucher.is_active }).eq("id", voucher.id);
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    await load();
  };

  if (loading) return <Spinner label="Đang tải voucher..." />;

  return (
    <Section
      title="Voucher"
      description="Mã giảm giá được kiểm tra và áp dụng bởi hàm máy chủ khi đặt hàng."
      actions={
        <Button
          size="sm"
          onClick={() => {
            setForm(EMPTY_VOUCHER);
            setOpen(true);
          }}
        >
          <Plus size={14} /> Thêm voucher
        </Button>
      }
    >
      <TableWrap>
        <thead>
          <tr>
            <Th>Mã</Th>
            <Th>Giảm</Th>
            <Th>Đơn tối thiểu</Th>
            <Th>Lượt dùng</Th>
            <Th>Hạn</Th>
            <Th>Trạng thái</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {vouchers.map((voucher) => (
            <tr key={voucher.id}>
              <Td className="font-mono font-semibold text-white">{voucher.code}</Td>
              <Td>
                {voucher.discount_type === "percent" ? `${voucher.value}%` : vnd(voucher.value)}
              </Td>
              <Td>{vnd(voucher.min_order)}</Td>
              <Td className="text-xs">
                {voucher.used_count}/{voucher.max_uses ?? "∞"}
              </Td>
              <Td className="text-xs text-slate-500">{voucher.ends_at ? formatDate(voucher.ends_at) : "Không giới hạn"}</Td>
              <Td>
                <Badge tone={voucher.is_active ? "mint" : "neutral"}>{voucher.is_active ? "Bật" : "Tắt"}</Badge>
              </Td>
              <Td>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setForm({
                        id: voucher.id,
                        code: voucher.code,
                        discount_type: voucher.discount_type,
                        value: String(voucher.value),
                        min_order: String(voucher.min_order),
                        max_uses: voucher.max_uses != null ? String(voucher.max_uses) : "",
                        starts_at: toLocalInput(voucher.starts_at),
                        ends_at: toLocalInput(voucher.ends_at),
                        is_active: voucher.is_active,
                      });
                      setOpen(true);
                    }}
                  >
                    <Pencil size={13} />
                  </Button>
                  <Button size="sm" variant={voucher.is_active ? "danger" : "outline"} onClick={() => toggle(voucher)}>
                    {voucher.is_active ? "Tắt" : "Bật"}
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
          {vouchers.length === 0 && (
            <tr>
              <Td className="text-slate-500">Chưa có voucher.</Td>
            </tr>
          )}
        </tbody>
      </TableWrap>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? "Sửa voucher" : "Thêm voucher"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Huỷ
            </Button>
            <Button onClick={save} loading={saving}>
              <Ticket size={14} /> Lưu
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mã" className="sm:col-span-2">
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="WELCOME10" />
          </Field>
          <Field label="Kiểu giảm">
            <Select
              value={form.discount_type}
              onChange={(e) => setForm({ ...form, discount_type: e.target.value as "percent" | "fixed" })}
            >
              <option value="percent">Phần trăm (%)</option>
              <option value="fixed">Số tiền cố định</option>
            </Select>
          </Field>
          <Field label="Giá trị">
            <Input type="number" min={1} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </Field>
          <Field label="Đơn tối thiểu (VND)">
            <Input type="number" min={0} value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} />
          </Field>
          <Field label="Số lượt tối đa" hint="Để trống = không giới hạn.">
            <Input type="number" min={1} value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} />
          </Field>
          <Field label="Bắt đầu">
            <Input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
          </Field>
          <Field label="Kết thúc">
            <Input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-xs text-slate-300 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="h-4 w-4 accent-cyan-400"
            />
            Đang hoạt động
          </label>
        </div>
      </Modal>
    </Section>
  );
}

const EMPTY_BANNER = {
  id: undefined as string | undefined,
  title: "",
  subtitle: "",
  image_url: "",
  link_url: "",
  sort: "0",
  is_active: true,
};

export function BannersAdmin() {
  const { toast } = useToast();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_BANNER);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("banners").select("*").order("sort");
    if (error) toast(errorMessage(error), "error");
    setBanners((data ?? []) as Banner[]);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!form.title.trim()) {
      toast("Nhập tiêu đề banner.", "error");
      return;
    }
    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle || null,
      image_url: form.image_url || null,
      link_url: form.link_url || null,
      sort: Number(form.sort) || 0,
      is_active: form.is_active,
    };
    setSaving(true);
    try {
      const { error } = form.id
        ? await supabase.from("banners").update(payload).eq("id", form.id)
        : await supabase.from("banners").insert(payload);
      if (error) throw error;
      toast("Đã lưu banner", "success");
      setOpen(false);
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (banner: Banner) => {
    const { error } = await supabase.from("banners").update({ is_active: !banner.is_active }).eq("id", banner.id);
    if (error) {
      toast(errorMessage(error), "error");
      return;
    }
    await load();
  };

  if (loading) return <Spinner label="Đang tải banner..." />;

  return (
    <Section
      title="Banner trang chủ"
      description="Banner hiển thị trên trang chủ theo thứ tự tăng dần."
      actions={
        <Button
          size="sm"
          onClick={() => {
            setForm(EMPTY_BANNER);
            setOpen(true);
          }}
        >
          <Plus size={14} /> Thêm banner
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {banners.map((banner) => (
          <Card key={banner.id} className="flex gap-3 p-3">
            <img
              src={banner.image_url || "/products/combo.svg"}
              alt=""
              className="h-20 w-24 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-bold text-white">{banner.title}</p>
                <Badge tone={banner.is_active ? "mint" : "neutral"}>{banner.is_active ? "Bật" : "Tắt"}</Badge>
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{banner.subtitle || "—"}</p>
              <div className="mt-2 flex gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setForm({
                      id: banner.id,
                      title: banner.title,
                      subtitle: banner.subtitle ?? "",
                      image_url: banner.image_url ?? "",
                      link_url: banner.link_url ?? "",
                      sort: String(banner.sort),
                      is_active: banner.is_active,
                    });
                    setOpen(true);
                  }}
                >
                  <Pencil size={12} /> Sửa
                </Button>
                <Button size="sm" variant={banner.is_active ? "danger" : "outline"} onClick={() => toggle(banner)}>
                  {banner.is_active ? "Tắt" : "Bật"}
                </Button>
              </div>
            </div>
          </Card>
        ))}
        {banners.length === 0 && <p className="text-xs text-slate-500">Chưa có banner.</p>}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? "Sửa banner" : "Thêm banner"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Huỷ
            </Button>
            <Button onClick={save} loading={saving}>
              Lưu banner
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Tiêu đề">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Mô tả ngắn">
            <Input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
          </Field>
          <Field label="Liên kết">
            <Input value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} placeholder="/flash-sale" />
          </Field>
          <Field label="Thứ tự">
            <Input type="number" value={form.sort} onChange={(e) => setForm({ ...form, sort: e.target.value })} />
          </Field>
          <Field label="Ảnh">
            <div className="flex flex-wrap items-center gap-2">
              {form.image_url && <img src={form.image_url} alt="" className="h-14 w-20 rounded-lg object-cover" />}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">
                {uploading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Upload size={14} />}
                Tải ảnh
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    try {
                      const url = await uploadProductImage(file);
                      setForm((prev) => ({ ...prev, image_url: url }));
                    } catch (err) {
                      toast(errorMessage(err), "error");
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <Input
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="hoặc URL ảnh"
                className="flex-1"
              />
            </div>
          </Field>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="h-4 w-4 accent-cyan-400"
            />
            Đang hiển thị
          </label>
        </div>
      </Modal>
    </Section>
  );
}

const SETTING_FIELDS: { key: string; label: string; hint?: string }[] = [
  { key: "site_name", label: "Tên website" },
  { key: "slogan", label: "Slogan" },
  { key: "hotline", label: "Hotline" },
  { key: "bank_info", label: "Thông tin chuyển khoản", hint: "Ngân hàng • số tài khoản • chủ tài khoản" },
  { key: "momo_number", label: "Số MoMo" },
  { key: "zalopay_number", label: "Số ZaloPay" },
];

export function SettingsAdmin() {
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("site_settings").select("*");
    if (error) toast(errorMessage(error), "error");
    const map: Record<string, string> = {};
    for (const row of (data ?? []) as { key: string; value: unknown }[]) {
      map[row.key] = row.value == null ? "" : String(row.value);
    }
    setValues(map);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      const rows = SETTING_FIELDS.map((field) => ({ key: field.key, value: values[field.key] ?? "" }));
      const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
      if (error) throw error;
      toast("Đã lưu cài đặt website", "success");
      await load();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Đang tải cài đặt..." />;

  return (
    <Section title="Cài đặt website" description="Thông tin hiển thị trên trang chủ và trang nạp tiền.">
      <Card className="grid gap-3 p-4 sm:grid-cols-2">
        {SETTING_FIELDS.map((field) => (
          <Field key={field.key} label={field.label} hint={field.hint}>
            <Input
              value={values[field.key] ?? ""}
              onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
            />
          </Field>
        ))}
        <div className="sm:col-span-2">
          <Button onClick={save} loading={saving}>
            <Save size={15} /> Lưu cài đặt
          </Button>
        </div>
      </Card>
      <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <ImagePlus size={12} /> Các khoá này được phép đọc công khai; mọi khoá khác chỉ admin đọc được.
      </p>
    </Section>
  );
}

export function LogsAdmin() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("activity_logs")
        .select("*, profile:profiles(username)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) toast(errorMessage(error), "error");
      setLogs((data ?? []) as ActivityLog[]);
      setLoading(false);
    })();
  }, [toast]);

  if (loading) return <Spinner label="Đang tải nhật ký..." />;

  return (
    <Section title="Nhật ký hoạt động" description="Ghi nhận đơn hàng, nạp tiền và thao tác quản trị.">
      <TableWrap>
        <thead>
          <tr>
            <Th>Hành động</Th>
            <Th>Người thực hiện</Th>
            <Th>Đối tượng</Th>
            <Th>Chi tiết</Th>
            <Th>Thời gian</Th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <Td className="font-mono text-xs text-neon">{log.action}</Td>
              <Td className="text-xs">{log.profile?.username ?? "Hệ thống"}</Td>
              <Td className="text-xs">
                {log.entity ?? "—"}
                {log.entity_id ? <span className="text-slate-500"> #{log.entity_id.slice(0, 8)}</span> : null}
              </Td>
              <Td className="max-w-64 truncate text-[11px] text-slate-500">
                {log.meta ? JSON.stringify(log.meta) : "—"}
              </Td>
              <Td className="text-xs text-slate-500">{formatDate(log.created_at)}</Td>
            </tr>
          ))}
          {logs.length === 0 && (
            <tr>
              <Td className="text-slate-500">Chưa có hoạt động.</Td>
            </tr>
          )}
        </tbody>
      </TableWrap>
    </Section>
  );
}
