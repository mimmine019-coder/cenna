import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Mail, Lock, UserRound, AtSign, ShieldCheck } from "lucide-react";
import { Logo } from "../components/Logo";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { useToast } from "../components/Toast";

function AuthLayout({ children, title, sub }: { children: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="auth-page">
      <div className="card glow auth-card">
        <Logo />
        <h1 className="auth-title">{title}</h1>
        <p className="auth-sub">{sub}</p>
        {children}
      </div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      const from = (location.state as any)?.from;
      navigate(from || "/dashboard", { replace: true });
    } catch (err: any) {
      setError(err.message || "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" sub="Sign in to manage your CENNA PROFILE.">
      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor="email"><Mail size={12} /> Email</label>
          <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div className="field">
          <label className="label" htmlFor="password"><Lock size={12} /> Password</label>
          <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        {error && <div className="error-text">{error}</div>}
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <span className="spinner" /> : <ShieldCheck size={17} />} Sign in
        </button>
      </form>
      <div className="row between" style={{ marginTop: 12 }}>
        <Link className="small" style={{ color: "#c084fc" }} to="/forgot-password">Forgot password?</Link>
        <span className="small muted">New here? <Link to="/register" style={{ color: "#c084fc", fontWeight: 600 }}>Create account</Link></span>
      </div>
      <div className="auth-alt"><Link to="/"><ArrowLeft size={12} /> Back to home</Link></div>
    </AuthLayout>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const [form, setForm] = useState({ email: "", username: "", displayName: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await register({ email: form.email, username: form.username, password: form.password, displayName: form.displayName || form.username });
      push("success", "Account created — welcome to CENNA PROFILE");
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err.message || "Could not create account");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Create your profile" sub="Free forever. No premium locks, no credit card.">
      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor="email"><Mail size={12} /> Email</label>
          <input id="email" className="input" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
        </div>
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="username"><AtSign size={12} /> Username</label>
            <input id="username" className="input" required minLength={3} maxLength={20} value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="cenna" />
          </div>
          <div className="field">
            <label className="label" htmlFor="displayName"><UserRound size={12} /> Display name</label>
            <input id="displayName" className="input" maxLength={40} value={form.displayName} onChange={(e) => set("displayName", e.target.value)} placeholder="Cenna" />
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="password"><Lock size={12} /> Password</label>
            <input id="password" className="input" type="password" required minLength={8} value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="At least 8 characters" />
          </div>
          <div className="field">
            <label className="label" htmlFor="confirm"><Lock size={12} /> Confirm</label>
            <input id="confirm" className="input" type="password" required value={form.confirm} onChange={(e) => set("confirm", e.target.value)} placeholder="Repeat password" />
          </div>
        </div>
        {error && <div className="error-text">{error}</div>}
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <span className="spinner" /> : null} Create free account
        </button>
      </form>
      <div className="auth-alt">Already have an account? <Link to="/login">Sign in</Link></div>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ message: string; devResetUrl?: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ message: string; devResetUrl?: string }>("/auth/forgot-password", { method: "POST", body: { email } });
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Could not create a reset link");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Reset your password" sub="We will create a one-hour reset link for your account.">
      {result ? (
        <div className="stack">
          <div className="chip green" style={{ padding: "8px 12px" }}>Request received</div>
          <p className="small muted">{result.message}</p>
          {result.devResetUrl && (
            <div className="stack" style={{ gap: 6 }}>
              <span className="hint">No email provider is configured in this environment, so the generated link is shown here (development only).</span>
              <Link className="btn btn-primary" to={result.devResetUrl.replace(/^https?:\/\/[^/]+/, "")}>Open reset link</Link>
            </div>
          )}
          <Link className="btn btn-ghost btn-block" to="/login">Back to sign in</Link>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="email"><Mail size={12} /> Account email</label>
            <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          {error && <div className="error-text">{error}</div>}
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? <span className="spinner" /> : null} Send reset link
          </button>
          <Link className="btn btn-ghost btn-block" to="/login"><ArrowLeft size={15} /> Back to sign in</Link>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { push } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const token = params.get("token") || "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError("Passwords do not match");
    setBusy(true);
    setError("");
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      push("success", "Password updated — sign in with your new password");
      navigate("/login", { replace: true });
    } catch (err: any) {
      setError(err.message || "Could not reset password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Choose a new password" sub="Your other sessions will be signed out.">
      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor="password"><Lock size={12} /> New password</label>
          <input id="password" className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="field">
          <label className="label" htmlFor="confirm"><Lock size={12} /> Confirm password</label>
          <input id="confirm" className="input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        {!token && <div className="error-text">This link is missing its token. Request a new reset link.</div>}
        {error && <div className="error-text">{error}</div>}
        <button className="btn btn-primary btn-block btn-lg" disabled={busy || !token}>
          {busy ? <span className="spinner" /> : null} Update password
        </button>
      </form>
      <div className="auth-alt"><Link to="/forgot-password">Request a new link</Link></div>
    </AuthLayout>
  );
}
