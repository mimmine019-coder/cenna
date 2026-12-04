import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, KeyRound, LogOut, Mail, ShieldCheck, UserRound, Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../lib/api";
import { supabase } from "../lib/supabase";
import { formatDay, vnd } from "../lib/format";
import { Badge, Button, Card, Field, Input, buttonClass } from "../components/ui";

export default function Account() {
  const { user, profile, wallet, isAdmin, updateUsername, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState(profile?.username ?? "");
  const [savingName, setSavingName] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setUsername(profile?.username ?? "");
  }, [profile]);

  const saveName = async () => {
    setSavingName(true);
    try {
      await updateUsername(username);
      toast("Đã cập nhật tên hiển thị", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSavingName(false);
    }
  };

  const savePassword = async () => {
    if (password.length < 6) {
      toast("Mật khẩu mới cần ít nhất 6 ký tự.", "error");
      return;
    }
    if (password !== confirm) {
      toast("Mật khẩu nhập lại không khớp.", "error");
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirm("");
      toast("Đã đổi mật khẩu", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const doSignOut = async () => {
    await signOut();
    toast("Đã đăng xuất", "info");
    navigate("/");
  };

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neon">Tài khoản</p>
        <h1 className="text-2xl font-black text-white">Hồ sơ &amp; bảo mật</h1>
      </header>

      <Card className="flex flex-wrap items-center gap-4 p-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-neon to-violet text-xl font-black text-ink">
          {(profile?.username || user?.email || "U").charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-lg font-bold text-white">{profile?.username || "Cenna User"}</p>
            {isAdmin && <Badge tone="violet">Admin</Badge>}
          </div>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
            <CalendarDays size={11} /> Thành viên từ {formatDay(profile?.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/wallet" className={buttonClass("ghost", "sm")}>
            <Wallet size={14} /> {vnd(wallet?.available ?? 0)}
          </Link>
          <Button variant="danger" size="sm" onClick={doSignOut}>
            <LogOut size={14} /> Đăng xuất
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
            <UserRound size={16} className="text-neon" /> Thông tin cá nhân
          </h2>

          <Field label="Tên hiển thị">
            <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="cenna_player" />
          </Field>

          <Field label="Email" hint="Email dùng để đăng nhập và không thể đổi tại đây.">
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input value={user?.email ?? ""} readOnly className="pl-9 opacity-70" />
            </div>
          </Field>

          <Button onClick={saveName} loading={savingName} disabled={!username.trim()}>
            Lưu thay đổi
          </Button>
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
            <ShieldCheck size={16} className="text-mint" /> Bảo mật
          </h2>

          <Field label="Mật khẩu mới">
            <div className="relative">
              <KeyRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự"
                className="pl-9"
                autoComplete="new-password"
              />
            </div>
          </Field>

          <Field label="Nhập lại mật khẩu mới">
            <Input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
            />
          </Field>

          <Button onClick={savePassword} loading={savingPassword} variant="ghost">
            Đổi mật khẩu
          </Button>

          <p className="text-[10px] leading-relaxed text-slate-500">
            Số dư ví không thể thay đổi từ trình duyệt. Mọi giao dịch tiền tệ được thực thi bởi
            hàm bảo mật trên máy chủ.
          </p>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link to="/orders" className={buttonClass("ghost", "lg", "w-full")}>
          Đơn hàng của tôi
        </Link>
        <Link to="/wallet" className={buttonClass("ghost", "lg", "w-full")}>
          Ví &amp; giao dịch
        </Link>
        {isAdmin ? (
          <Link to="/admin" className={buttonClass("outline", "lg", "w-full")}>
            <ShieldCheck size={16} /> Admin dashboard
          </Link>
        ) : (
          <Link to="/acc" className={buttonClass("primary", "lg", "w-full")}>
            Tiếp tục mua sắm
          </Link>
        )}
      </div>
    </div>
  );
}
