import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../lib/auth";

export function ProtectedRoute({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-page">
        <div className="loading-row">
          <span className="spinner" /> Loading your session…
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== "admin") {
    return (
      <div className="content" style={{ paddingTop: 60 }}>
        <div className="empty" style={{ maxWidth: 480, margin: "0 auto" }}>
          <ShieldAlert />
          <strong>Admin access required</strong>
          <span>This area is protected on the server. Your account does not have the admin role.</span>
          <a className="btn btn-ghost" href="/dashboard">
            Back to dashboard
          </a>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
