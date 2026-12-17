import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../lib/api';
import type { AdminDeviceRow } from '../../lib/adminTypes';
import type { Category, Platform } from '../../types';

const EMPTY_DRAFT = {
  brand: '',
  platform: 'android' as Platform,
  category: 'phone' as Category,
  model: '',
  screenInches: '6.5',
  resolution: '1080x2400',
  refreshRate: '120',
  chipTier: '3',
};

export default function DevicesTab() {
  const [devices, setDevices] = useState<AdminDeviceRow[]>([]);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback((): void => {
    const q = query.trim();
    api
      .get<{ devices: AdminDeviceRow[] }>(`/admin/devices${q ? `?q=${encodeURIComponent(q)}` : ''}`)
      .then((response) => setDevices(response.devices))
      .catch((caught) => setError(errorMessage(caught)));
  }, [query]);

  useEffect(() => {
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const updateLocal = (id: string, patch: Partial<AdminDeviceRow>): void => {
    setDevices((current) => current.map((device) => (device.id === id ? { ...device, ...patch } : device)));
  };

  const addDevice = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.post('/admin/devices', {
        brand: draft.brand.trim(),
        platform: draft.platform,
        category: draft.category,
        model: draft.model.trim(),
        screenInches: Number(draft.screenInches),
        resolution: draft.resolution.trim(),
        refreshRate: Number(draft.refreshRate),
        chipTier: Number(draft.chipTier),
      });
      setDraft({ ...EMPTY_DRAFT, platform: draft.platform, category: draft.category });
      setMessage('Đã thêm thiết bị.');
      load();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const saveDevice = async (device: AdminDeviceRow): Promise<void> => {
    setError(null);
    setMessage(null);
    try {
      await api.patch(`/admin/devices/${device.id}`, {
        screenInches: device.screenInches,
        refreshRate: device.refreshRate,
        chipTier: device.chipTier,
        resolution: device.resolution,
      });
      setMessage(`Đã cập nhật ${device.model}.`);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const removeDevice = async (device: AdminDeviceRow): Promise<void> => {
    setError(null);
    try {
      await api.del(`/admin/devices/${device.id}`);
      setDevices((current) => current.filter((item) => item.id !== device.id));
      setMessage(`Đã xóa ${device.model}.`);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel">
        <h3>Thêm thiết bị</h3>
        <form onSubmit={(event) => void addDevice(event)}>
          <div className="admin-form">
            <div className="field">
              <label className="field-label" htmlFor="device-brand">
                Hãng
              </label>
              <input
                id="device-brand"
                className="input"
                value={draft.brand}
                onChange={(event) => setDraft({ ...draft, brand: event.target.value })}
                required
                maxLength={40}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-model">
                Model
              </label>
              <input
                id="device-model"
                className="input"
                value={draft.model}
                onChange={(event) => setDraft({ ...draft, model: event.target.value })}
                required
                maxLength={80}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-platform">
                Hệ điều hành
              </label>
              <select
                id="device-platform"
                className="input"
                value={draft.platform}
                onChange={(event) => setDraft({ ...draft, platform: event.target.value as Platform })}
              >
                <option value="android">Android</option>
                <option value="ios">iOS</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-category">
                Loại
              </label>
              <select
                id="device-category"
                className="input"
                value={draft.category}
                onChange={(event) => setDraft({ ...draft, category: event.target.value as Category })}
              >
                <option value="phone">Điện thoại</option>
                <option value="tablet">Máy tính bảng</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-screen">
                Màn hình (inch)
              </label>
              <input
                id="device-screen"
                className="input"
                type="number"
                step={0.1}
                min={3}
                max={20}
                value={draft.screenInches}
                onChange={(event) => setDraft({ ...draft, screenInches: event.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-resolution">
                Độ phân giải
              </label>
              <input
                id="device-resolution"
                className="input"
                value={draft.resolution}
                onChange={(event) => setDraft({ ...draft, resolution: event.target.value })}
                required
                maxLength={40}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-refresh">
                Tần số quét (Hz)
              </label>
              <input
                id="device-refresh"
                className="input"
                type="number"
                min={30}
                max={240}
                value={draft.refreshRate}
                onChange={(event) => setDraft({ ...draft, refreshRate: event.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="device-chip">
                Chip tier (1–5)
              </label>
              <input
                id="device-chip"
                className="input"
                type="number"
                min={1}
                max={5}
                value={draft.chipTier}
                onChange={(event) => setDraft({ ...draft, chipTier: event.target.value })}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            {busy ? 'Đang thêm…' : 'Thêm thiết bị'}
          </button>
        </form>
      </div>

      {error && <div className="form-error">{error}</div>}
      {message && <div className="form-success">{message}</div>}

      <div className="panel">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0 }}>Danh sách ({devices.length})</h3>
          <input
            className="input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm model hoặc hãng…"
            aria-label="Tìm thiết bị"
            style={{ maxWidth: 260, marginLeft: 'auto', padding: '8px 11px', fontSize: '0.84rem' }}
          />
        </div>

        <div className="device-table-wrap">
          <table className="device-table">
            <thead>
              <tr>
                <th scope="col">Model</th>
                <th scope="col">Hãng</th>
                <th scope="col">Nền tảng</th>
                <th scope="col">Màn hình</th>
                <th scope="col">Hz</th>
                <th scope="col">Chip</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => (
                <tr key={device.id}>
                  <td>{device.model}</td>
                  <td>{device.brand}</td>
                  <td>
                    {device.platform} · {device.category}
                  </td>
                  <td>
                    <input
                      className="input"
                      type="number"
                      step={0.1}
                      min={3}
                      max={20}
                      value={device.screenInches}
                      onChange={(event) => updateLocal(device.id, { screenInches: Number(event.target.value) })}
                      style={{ width: 80, padding: '6px 8px', fontSize: '0.8rem' }}
                      aria-label={`Màn hình ${device.model}`}
                    />
                  </td>
                  <td>
                    <input
                      className="input"
                      type="number"
                      min={30}
                      max={240}
                      value={device.refreshRate}
                      onChange={(event) => updateLocal(device.id, { refreshRate: Number(event.target.value) })}
                      style={{ width: 76, padding: '6px 8px', fontSize: '0.8rem' }}
                      aria-label={`Tần số quét ${device.model}`}
                    />
                  </td>
                  <td>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      max={5}
                      value={device.chipTier}
                      onChange={(event) => updateLocal(device.id, { chipTier: Number(event.target.value) })}
                      style={{ width: 60, padding: '6px 8px', fontSize: '0.8rem' }}
                      aria-label={`Chip tier ${device.model}`}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-btn" onClick={() => void saveDevice(device)}>
                        Lưu
                      </button>
                      <button type="button" className="icon-btn is-danger" onClick={() => void removeDevice(device)}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
