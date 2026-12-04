import { BrowserRouter, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Wallet from "./pages/Wallet";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Account from "./pages/Account";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Admin from "./pages/admin/Admin";
import Legal from "./pages/Legal";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />

          <Route
            path="/acc"
            element={
              <Catalog
                type="account"
                eyebrow="Tài khoản game"
                title="ACC game chất lượng"
                description="Tài khoản Free Fire và Roblox đã xác minh, giao thông tin đăng nhập ngay sau khi thanh toán."
              />
            }
          />
          <Route
            path="/kc"
            element={
              <Catalog
                type="currency"
                eyebrow="Nạp game"
                title="KC & Robux"
                description="Nạp KC Free Fire và Robux Roblox, xử lý nhanh và theo dõi trạng thái ngay trong đơn hàng."
              />
            }
          />
          <Route
            path="/combo"
            element={
              <Catalog
                type="combo"
                eyebrow="Tiết kiệm"
                title="Combo & ưu đãi"
                description="Gói kết hợp tài khoản và tiền tệ, giá tốt hơn khi mua lẻ."
              />
            }
          />
          <Route
            path="/flash-sale"
            element={
              <Catalog
                sale
                eyebrow="Ưu đãi giới hạn"
                title="Flash sale"
                description="Giá giảm chỉ trong thời gian ngắn. Thanh toán bằng ví CENNA để giữ giá."
              />
            }
          />

          <Route path="/product/:slug" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />

          <Route
            path="/wallet"
            element={
              <ProtectedRoute>
                <Wallet />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <Account />
              </ProtectedRoute>
            }
          />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/legal" element={<Legal />} />

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <Admin />
              </AdminRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
