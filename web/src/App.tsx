import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Account from './pages/Account';
import Admin from './pages/Admin';
import AuthPage from './pages/AuthPage';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/dang-nhap" element={<AuthPage mode="login" />} />
        <Route path="/dang-ky" element={<AuthPage mode="register" />} />
        <Route path="/tai-khoan" element={<Account />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/trang-chu" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
