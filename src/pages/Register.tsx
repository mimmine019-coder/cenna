import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, UserPlus, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../lib/api";
import { Button, Card, Field, Input } from "../components/ui";
import Logo from "../components/Logo";

export default function Register() {
  const { user, loading, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [needsConfirm, setNeedsConfirm] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/", { replace: true });
  }, [user, loading, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");

    if (username.trim().length < 3) {
      setFormError("Tên hiển thị cần ít nhất 3 ký tự.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Email không hợp lệ.");
      return;
    }
    if (password.length < 6) {
      setFormError("Mật khẩu cần ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirm) {
      setFormError("Mật khẩu nhập lại không khớp.");
      return;
    }
    if (!agree) {
      setFormError("Bạn cần đồng ý với điều khoản sử dụng.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp(email.trim(), password, username.trim());
      if (result === "confirm-email") {
        setNeedsConfirm(true);
        toast("Kiểm tra email để xác nhận tài khoản.", "info");
      } else {
        toast("Tạo tài khoản thành công", "success");
        navigate("/", { replace: true });
      }
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const google = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      toast(`${errorMessage(err)} Google cần được bật trong Supabase Auth trước khi dùng.`, "error");
    }
  };

  if (needsConfirm) {
    return (
      <Card className="mx-auto max-w-md p-6 text-center">
        <Mail className="mx-auto mb-3 text-neon" size={32} />
        <h1 className="text-lg font-bold text-white">Xác nhận email</h1>
        <p className="mt-2 text-sm text-slate-400">
          Chúng tôi đã gửi liên kết xác nhận tới <span className="font-semibold text-white">{email}</span>. Xác
          nhận xong hãy đăng nhập.
        </p>
        <Link to="/login" className="mt-5 inline-block text-sm font-semibold text-neon hover:underline">
          Về trang đăng nhập
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2 md:items-center">
      <div className="hidden space-y-4 md:block">
        <Logo />
        <h1 className="text-3xl font-black leading-tight text-white">
          Tạo tài khoản <span className="text-gradient">CENNA</span>
        </h1>
        <p className="text-sm leading-relaxed text-slate-400">
          Một tài khoản cho ví, đơn hàng và kho ACC. Bạn có thể nạp tiền, mua sản phẩm và theo dõi
          mọi giao dịch trong cùng một nơi.
        </p>
        <ul className="space-y-2 text-sm text-slate-300">
          {["Miễn phí tạo tài khoản", "Ví riêng bảo mật", "Hỗ trợ 24/7"].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-violet" /> {item}
            </li>
          ))}
        </ul>
      </div>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-white">Đăng ký</h2>
        <p className="mt-1 text-xs text-slate-400">Chỉ mất chưa đầy một phút.</p>

        <form className="mt-4 space-y-3" onSubmit={submit}>
          <Field label="Tên hiển thị">
            <div className="relative">
              <UserRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="cenna_player"
                className="pl-9"
                autoComplete="username"
                required
              />
            </div>
          </Field>

          <Field label="Email">
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@email.com"
                className="pl-9"
                autoComplete="email"
                required
              />
            </div>
          </Field>

          <Field label="Mật khẩu">
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ít nhất 6 ký tự"
                className="pl-9 pr-10"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:text-white"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </Field>

          <Field label="Nhập lại mật khẩu">
            <Input
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              required
            />
          </Field>

          <label className="flex items-start gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 accent-cyan-400"
            />
            <span>
              Tôi đồng ý với{" "}
              <Link to="/legal" className="text-neon hover:underline">
                điều khoản và chính sách
              </Link>{" "}
              của CENNA SHOP.
            </span>
          </label>

          {formError && <p className="text-xs font-semibold text-rose-300">{formError}</p>}

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            <UserPlus size={17} /> Tạo tài khoản
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
          <span className="h-px flex-1 bg-white/10" /> hoặc <span className="h-px flex-1 bg-white/10" />
        </div>

        <Button type="button" variant="ghost" className="w-full" onClick={google}>
          Tiếp tục với Google
        </Button>

        <p className="mt-4 text-center text-xs text-slate-400">
          Đã có tài khoản?{" "}
          <Link to="/login" className="font-semibold text-neon hover:underline">
            Đăng nhập
          </Link>
        </p>
      </Card>
    </div>
  );
}
