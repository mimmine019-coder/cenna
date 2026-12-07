import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, Mail, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../lib/api";
import { Button, Card, Field, Input } from "../components/ui";
import Logo from "../components/Logo";

export default function Login() {
  const { user, loading, signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const from = (location.state as { from?: string } | null)?.from || "/";

  useEffect(() => {
    if (!loading && user) navigate(from, { replace: true });
  }, [user, loading, navigate, from]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Email không hợp lệ.");
      return;
    }
    if (password.length < 6) {
      setFormError("Mật khẩu cần ít nhất 6 ký tự.");
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      toast("Đăng nhập thành công", "success");
      navigate(from, { replace: true });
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
      toast(
        `${errorMessage(err)} Google cần được bật trong Supabase Auth trước khi dùng.`,
        "error"
      );
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2 md:items-center">
      <div className="hidden space-y-4 md:block">
        <Logo />
        <h1 className="text-3xl font-black leading-tight text-white">
          Chào mừng trở lại <span className="text-gradient">CENNA SHOP</span>
        </h1>
        <p className="text-sm leading-relaxed text-slate-400">
          Đăng nhập để xem số dư ví, đơn hàng và thông tin tài khoản game đã mua. Mọi giao dịch
          được xử lý và bảo vệ trên máy chủ.
        </p>
        <ul className="space-y-2 text-sm text-slate-300">
          {["Ví CENNA bảo mật", "Giao ACC tự động", "Lịch sử giao dịch minh bạch"].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-neon" /> {item}
            </li>
          ))}
        </ul>
      </div>

      <Card className="p-5">
        <h2 className="text-lg font-bold text-white">Đăng nhập</h2>
        <p className="mt-1 text-xs text-slate-400">Sử dụng email và mật khẩu của bạn.</p>

        <form className="mt-4 space-y-3" onSubmit={submit}>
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
                placeholder="••••••••"
                className="pl-9 pr-10"
                autoComplete="current-password"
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

          {formError && <p className="text-xs font-semibold text-rose-300">{formError}</p>}

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            <LogIn size={17} /> Đăng nhập
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
          <span className="h-px flex-1 bg-white/10" /> hoặc <span className="h-px flex-1 bg-white/10" />
        </div>

        <Button type="button" variant="ghost" className="w-full" onClick={google}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.6 14.6 2.7 12 2.7 6.9 2.7 2.7 6.9 2.7 12s4.2 9.3 9.3 9.3c5.4 0 9-3.8 9-9.1 0-.6-.1-1.1-.2-1.6H12z"
            />
          </svg>
          Tiếp tục với Google
        </Button>

        <p className="mt-4 text-center text-xs text-slate-400">
          Chưa có tài khoản?{" "}
          <Link to="/register" className="font-semibold text-neon hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </Card>
    </div>
  );
}
