import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "./ui";

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin } = useAuth();

  if (loading) return <Spinner label="Đang kiểm tra quyền truy cập..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: "/admin" }} />;

  if (!isAdmin) {
    return (
      <div className="glass mx-auto mt-10 max-w-md rounded-2xl p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 text-rose-400" size={36} />
        <h1 className="text-lg font-bold text-white">Không có quyền truy cập</h1>
        <p className="mt-2 text-sm text-slate-400">
          Khu vực quản trị chỉ dành cho tài khoản admin. Quyền được kiểm tra trên máy chủ qua RLS.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
