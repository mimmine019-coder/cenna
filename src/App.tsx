import type { ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'

import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Shop from './pages/Shop'
import GameDetail from './pages/GameDetail'
import Orders from './pages/Orders'
import Wallet from './pages/Wallet'
import Account from './pages/Account'
import Notifications from './pages/Notifications'

import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminUserDetail from './pages/admin/AdminUserDetail'
import AdminApproval from './pages/admin/AdminApproval'
import AdminOrders from './pages/admin/AdminOrders'
import AdminCatalog from './pages/admin/AdminCatalog'
import AdminLocks from './pages/admin/AdminLocks'
import AdminTokens from './pages/admin/AdminTokens'
import AdminLogs from './pages/admin/AdminLogs'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

const protect = (node: ReactNode) => <ProtectedRoute>{node}</ProtectedRoute>

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:slug" element={<GameDetail />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/orders" element={protect(<Orders />)} />
          <Route path="/wallet" element={protect(<Wallet />)} />
          <Route path="/account" element={protect(<Account />)} />
          <Route path="/notifications" element={protect(<Notifications />)} />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="users/:id" element={<AdminUserDetail />} />
            <Route path="approval" element={<AdminApproval />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="catalog" element={<AdminCatalog />} />
            <Route path="locks" element={<AdminLocks />} />
            <Route path="tokens" element={<AdminTokens />} />
            <Route path="logs" element={<AdminLogs />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
