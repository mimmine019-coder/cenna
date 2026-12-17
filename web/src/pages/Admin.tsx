import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import ContentTab from '../components/admin/ContentTab';
import DevicesTab from '../components/admin/DevicesTab';
import ErrorsTab from '../components/admin/ErrorsTab';
import OverviewTab from '../components/admin/OverviewTab';
import PresetsTab from '../components/admin/PresetsTab';
import UsersTab from '../components/admin/UsersTab';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'users', label: 'Người dùng' },
  { key: 'devices', label: 'Thiết bị' },
  { key: 'presets', label: 'Preset & thuật toán' },
  { key: 'content', label: 'Nội dung' },
  { key: 'errors', label: 'Lỗi hệ thống' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default function Admin() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<TabKey>('overview');

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 0' }}>
        <div className="skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  if (!user) return <Navigate to="/dang-nhap" replace />;

  // The UI check is only a convenience: every /api/admin route re-checks the role.
  if (user.role !== 'admin') {
    return (
      <div className="container" style={{ padding: '96px 0' }}>
        <div className="notice is-accent">
          Tài khoản của bạn không có quyền truy cập khu vực quản trị. <Link to="/">Về trang chủ</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container admin-wrap">
      <div className="admin-head">
        <div>
          <span className="eyebrow">ADMIN DASHBOARD</span>
          <h1 className="section-title" style={{ fontSize: '1.7rem' }}>
            Quản trị ĐỎ NHẠY FF
          </h1>
          <p className="hint" style={{ marginTop: 6 }}>
            Đăng nhập với {user.email}
          </p>
        </div>
        <Link className="btn btn-ghost btn-sm" to="/">
          Về trang chủ
        </Link>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Khu vực quản trị">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`admin-tab${tab === item.key ? ' is-active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'users' && <UsersTab currentUserId={user.id} />}
      {tab === 'devices' && <DevicesTab />}
      {tab === 'presets' && <PresetsTab />}
      {tab === 'content' && <ContentTab />}
      {tab === 'errors' && <ErrorsTab />}
    </div>
  );
}
