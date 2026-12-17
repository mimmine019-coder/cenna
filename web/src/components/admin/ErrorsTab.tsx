import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import type { AdminErrorRow } from '../../lib/adminTypes';
import { formatDate } from '../../lib/format';

export default function ErrorsTab() {
  const [errors, setErrors] = useState<AdminErrorRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const load = (): void => {
    api
      .get<{ errors: AdminErrorRow[] }>('/admin/errors')
      .then((response) => setErrors(response.errors))
      .catch((caught) => setMessage(errorMessage(caught)));
  };

  useEffect(load, []);

  const clear = async (): Promise<void> => {
    try {
      await api.del('/admin/errors');
      setErrors([]);
      setMessage('Đã xóa toàn bộ log lỗi.');
    } catch (caught) {
      setMessage(errorMessage(caught));
    }
  };

  return (
    <div className="panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0 }}>Lỗi hệ thống ({errors.length})</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="icon-btn" onClick={load}>
            Tải lại
          </button>
          <button type="button" className="icon-btn is-danger" onClick={() => void clear()}>
            Xóa log
          </button>
        </div>
      </div>

      {message && <div className="notice" style={{ marginTop: 12 }}>{message}</div>}

      {errors.length === 0 ? (
        <div className="empty" style={{ marginTop: 12 }}>
          Không có lỗi nào được ghi lại.
        </div>
      ) : (
        <div className="data-list" style={{ marginTop: 12 }}>
          {errors.map((error) => (
            <div key={error.id} className="data-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', gap: 10, width: '100%', justifyContent: 'space-between' }}>
                <strong style={{ color: '#ffc2c8' }}>{error.message}</strong>
                <span className="hint">{formatDate(error.createdAt)}</span>
              </div>
              <span className="hint">
                {error.level} · {error.path ?? '—'}
              </span>
              {error.detail && <pre className="code-block" style={{ width: '100%' }}>{error.detail}</pre>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
