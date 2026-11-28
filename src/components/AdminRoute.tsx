import type { ReactNode } from "react"
import { Link } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { me, loading } = useAuth()

  if (loading) {
    return (
      <div className="center-screen">
        <Loader2 className="spin" size={30} />
        <p>Đang kiểm tra quyền...</p>
      </div>
    )
  }

  if (!me) return <Link to="/login" replace />

  if (me.user.role !== 'admin') {
    return (
      <div className="center-screen">
        <ShieldAlert size={40} />
        <h2>Khu vực quản trị</h2>
        <p>Tài khoản của bạn không có quyền truy cập trang Admin.</p>
        <Link className="btn" to="/">
          Về trang chủ
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
