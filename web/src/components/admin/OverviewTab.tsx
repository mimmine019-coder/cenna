import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { AdminStats } from '../../types';

export default function OverviewTab() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AdminStats>('/admin/stats')
      .then(setStats)
      .catch((caught) => setError(errorMessage(caught)));
  }, []);

  if (error) return <div className="form-error">{error}</div>;
  if (!stats) return <div className="skeleton" style={{ height: 220 }} />;

  const maxDaily = Math.max(1, ...stats.daily.map((day) => day.count));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="stat-cards">
        <div className="stat-card">
          <div className="value">{stats.totals.users}</div>
          <div className="label">Người dùng</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.totals.generations}</div>
          <div className="label">Lượt tạo độ nhạy</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.totals.generations_today}</div>
          <div className="label">Lượt tạo 24h</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.totals.saved_configs}</div>
          <div className="label">Cấu hình đã lưu</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.totals.devices}</div>
          <div className="label">Thiết bị trong DB</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.totals.errors_today}</div>
          <div className="label">Lỗi 24h</div>
        </div>
      </div>

      <div className="admin-grid">
        <div className="panel">
          <h3>Lượt tạo 7 ngày</h3>
          {stats.daily.length === 0 ? (
            <div className="empty">Chưa có dữ liệu.</div>
          ) : (
            <div className="bar-chart">
              {stats.daily.map((day) => (
                <div key={day.day} className="bar">
                  <span>{day.count}</span>
                  <div className="bar-fill" style={{ height: `${(day.count / maxDaily) * 100}%` }} />
                  <span>{day.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Model được tạo nhiều nhất</h3>
          {stats.topModels.length === 0 ? (
            <div className="empty">Chưa có dữ liệu.</div>
          ) : (
            <div className="data-list">
              {stats.topModels.map((model) => (
                <div key={model.model_input} className="data-row">
                  <span>{model.model_input}</span>
                  <strong>{model.count}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Phân bổ theo chế độ</h3>
          {stats.presetUsage.length === 0 ? (
            <div className="empty">Chưa có dữ liệu.</div>
          ) : (
            <div className="data-list">
              {stats.presetUsage.map((usage) => (
                <div key={usage.preset_key} className="data-row">
                  <span>{usage.preset_key}</span>
                  <strong>{usage.count}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Lượt tạo gần đây</h3>
          {stats.recent.length === 0 ? (
            <div className="empty">Chưa có dữ liệu.</div>
          ) : (
            <div className="data-list">
              {stats.recent.map((entry) => (
                <div key={entry.id} className="data-row">
                  <span>
                    {entry.model_input}
                    <span className="hint"> · {entry.preset_key} · {entry.resolved_source}</span>
                  </span>
                  <span className="hint">{formatDate(entry.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
