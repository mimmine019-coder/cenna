import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';
import { PLATFORM_LABEL, PRESET_LABEL, formatDate } from '../lib/format';
import type { HistoryEntry, SavedConfig } from '../types';

export default function Account() {
  const { user, loading, logout, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [configs, setConfigs] = useState<SavedConfig[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setDataLoading(true);
    setDataError(null);
    try {
      const [configsResponse, historyResponse] = await Promise.all([
        api.get<{ configs: SavedConfig[] }>('/configs'),
        api.get<{ history: HistoryEntry[] }>('/sensitivity/history'),
      ]);
      setConfigs(configsResponse.configs);
      setHistory(historyResponse.history);
    } catch (caught) {
      setDataError(errorMessage(caught));
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    void load();
  }, [user, load]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 0' }}>
        <div className="skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  if (!user) return <Navigate to="/dang-nhap" replace />;

  const saveProfile = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setProfileBusy(true);
    setProfileError(null);
    setProfileMessage(null);
    try {
      const payload: { displayName?: string; currentPassword?: string; newPassword?: string } = {};
      if (displayName.trim() && displayName.trim() !== user.displayName) payload.displayName = displayName.trim();
      if (newPassword) {
        payload.newPassword = newPassword;
        payload.currentPassword = currentPassword;
      }
      if (!payload.displayName && !payload.newPassword) {
        setProfileMessage('Không có thay đổi nào để lưu.');
        return;
      }
      await updateProfile(payload);
      setCurrentPassword('');
      setNewPassword('');
      setProfileMessage('Đã cập nhật hồ sơ.');
    } catch (caught) {
      setProfileError(errorMessage(caught));
    } finally {
      setProfileBusy(false);
    }
  };

  const toggleFavorite = async (config: SavedConfig): Promise<void> => {
    try {
      const response = await api.patch<{ config: SavedConfig }>(`/configs/${config.id}`, {
        isFavorite: !config.isFavorite,
      });
      setConfigs((current) => current.map((item) => (item.id === config.id ? response.config : item)));
    } catch (caught) {
      setDataError(errorMessage(caught));
    }
  };

  const removeConfig = async (id: string): Promise<void> => {
    try {
      await api.del(`/configs/${id}`);
      setConfigs((current) => current.filter((item) => item.id !== id));
    } catch (caught) {
      setDataError(errorMessage(caught));
    }
  };

  const removeHistory = async (id: string): Promise<void> => {
    try {
      await api.del(`/sensitivity/history/${id}`);
      setHistory((current) => current.filter((item) => item.id !== id));
    } catch (caught) {
      setDataError(errorMessage(caught));
    }
  };

  const copySaved = async (config: SavedConfig): Promise<void> => {
    const text = [
      `ĐỎ NHẠY FF — ${config.deviceLabel}`,
      `Hệ điều hành: ${PLATFORM_LABEL[config.platform]} · ${PRESET_LABEL[config.presetKey]}`,
      '',
      ...config.params.map((param) => `- ${param.label}: ${param.value}`),
      '',
      `Nút bắn: ${config.fireButton.size}% · HUD ${config.fireButton.fingerCount} ngón`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(config.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      setDataError('Trình duyệt không cho phép sao chép tự động.');
    }
  };

  const handleLogout = (): void => {
    void logout().then(() => navigate('/'));
  };

  return (
    <div className="container account-wrap">
      <div className="account-head">
        <div>
          <span className="eyebrow">TÀI KHOẢN</span>
          <h1>{user.displayName}</h1>
          <p className="hint" style={{ marginTop: 6 }}>
            {user.email}
            {user.role === 'admin' && (
              <span className="chip badge-admin" style={{ marginLeft: 10 }}>
                Admin
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {user.role === 'admin' && (
            <Link className="btn btn-ghost btn-sm" to="/admin">
              Admin dashboard
            </Link>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Đăng xuất
          </button>
        </div>
      </div>

      {dataError && <div className="form-error">{dataError}</div>}

      <div className="account-grid">
        <div className="panel">
          <h3>Hồ sơ</h3>
          <form className="auth-form" onSubmit={(event) => void saveProfile(event)}>
            <div className="field">
              <label className="field-label" htmlFor="account-name">
                Tên hiển thị
              </label>
              <input
                id="account-name"
                className="input"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                minLength={2}
                maxLength={40}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="account-current">
                Mật khẩu hiện tại
              </label>
              <input
                id="account-current"
                className="input"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Chỉ cần khi đổi mật khẩu"
                autoComplete="current-password"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="account-new">
                Mật khẩu mới
              </label>
              <input
                id="account-new"
                className="input"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                autoComplete="new-password"
              />
            </div>
            {profileError && <div className="form-error">{profileError}</div>}
            {profileMessage && <div className="form-success">{profileMessage}</div>}
            <button type="submit" className="btn btn-primary" disabled={profileBusy}>
              {profileBusy ? 'Đang lưu…' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>

        <div className="panel">
          <h3>Lịch sử tạo độ nhạy ({history.length})</h3>
          {dataLoading ? (
            <div className="skeleton" style={{ height: 140 }} />
          ) : history.length === 0 ? (
            <div className="empty">Chưa có lần tạo nào. Hãy tạo cấu hình đầu tiên ở trang chủ.</div>
          ) : (
            <div className="data-list">
              {history.map((entry) => (
                <div key={entry.id} className="data-row">
                  <div>
                    <strong>{entry.modelInput}</strong>
                    <div className="hint">
                      {PRESET_LABEL[entry.presetKey]} · {PLATFORM_LABEL[entry.platform]} · {formatDate(entry.createdAt)}
                    </div>
                  </div>
                  <button type="button" className="icon-btn is-danger" onClick={() => void removeHistory(entry.id)}>
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <div className="section-head" style={{ marginBottom: 18 }}>
          <span className="eyebrow">ĐÃ LƯU</span>
          <h2 className="section-title" style={{ fontSize: '1.4rem' }}>
            Cấu hình yêu thích ({configs.length})
          </h2>
        </div>

        {dataLoading ? (
          <div className="skeleton" style={{ height: 180 }} />
        ) : configs.length === 0 ? (
          <div className="empty">Chưa lưu cấu hình nào. Nhấn “Lưu cấu hình” ở kết quả để thêm vào đây.</div>
        ) : (
          <div className="saved-list">
            {configs.map((config) => (
              <article key={config.id} className="saved-card">
                <div className="saved-head">
                  <div>
                    <div className="saved-title">{config.deviceLabel}</div>
                    <div className="saved-sub">
                      {PRESET_LABEL[config.presetKey]} · {formatDate(config.createdAt)}
                    </div>
                  </div>
                  {config.isFavorite && <span className="chip is-accent">Yêu thích</span>}
                </div>

                <div className="saved-params">
                  {config.params.map((param) => (
                    <span key={param.key} className="saved-param">
                      {param.label.split(' ').slice(-1)[0]}: <strong>{param.value}</strong>
                    </span>
                  ))}
                </div>

                <div className="hint">Nút bắn {config.fireButton.size}% · HUD {config.fireButton.fingerCount} ngón</div>

                <div className="saved-actions">
                  <button type="button" className="icon-btn" onClick={() => void toggleFavorite(config)}>
                    {config.isFavorite ? 'Bỏ yêu thích' : 'Yêu thích'}
                  </button>
                  <button type="button" className="icon-btn" onClick={() => void copySaved(config)}>
                    {copiedId === config.id ? 'Đã sao chép' : 'Sao chép'}
                  </button>
                  <button type="button" className="icon-btn is-danger" onClick={() => void removeConfig(config.id)}>
                    Xóa
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
