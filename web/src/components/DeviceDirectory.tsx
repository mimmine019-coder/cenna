import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { CATEGORY_LABEL, PLATFORM_LABEL } from '../lib/format';
import type { PublicDevice } from '../types';

interface BrandSummary {
  brand: string;
  platform: string;
  count: number;
}

export default function DeviceDirectory() {
  const [brands, setBrands] = useState<BrandSummary[]>([]);
  const [devices, setDevices] = useState<PublicDevice[]>([]);
  const [total, setTotal] = useState(0);
  const [activeBrand, setActiveBrand] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ brands: BrandSummary[] }>('/devices/brands')
      .then((response) => setBrands(response.brands))
      .catch(() => setBrands([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ limit: '60' });
      if (activeBrand !== 'all') params.set('brand', activeBrand);
      if (query.trim()) params.set('q', query.trim());

      api
        .get<{ devices: PublicDevice[]; total: number }>(`/devices?${params.toString()}`)
        .then((response) => {
          if (!active) return;
          setDevices(response.devices);
          setTotal(response.total);
        })
        .catch(() => {
          if (!active) return;
          setDevices([]);
          setTotal(0);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeBrand, query]);

  return (
    <section id="thiet-bi" className="section">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">DEVICE DATABASE</span>
          <h2 className="section-title">Danh sách thiết bị hỗ trợ</h2>
          <p className="section-sub">
            Dữ liệu thiết bị gồm hãng, hệ điều hành, kích thước màn hình, độ phân giải, tần số quét và phân hạng hiệu
            năng. Thiếu model của bạn? Vẫn tạo được cấu hình bằng thuật toán dự phòng.
          </p>
        </div>

        <div className="device-toolbar">
          <input
            className="input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo tên máy hoặc hãng…"
            aria-label="Tìm thiết bị"
            style={{ maxWidth: 320 }}
          />
          <span className="chip">{total} thiết bị trong database</span>
        </div>

        <div className="brand-grid">
          <button
            type="button"
            className={`brand-card${activeBrand === 'all' ? ' is-active' : ''}`}
            onClick={() => setActiveBrand('all')}
          >
            Tất cả hãng
            <span className="count">{brands.reduce((sum, brand) => sum + brand.count, 0)}</span>
          </button>
          {brands.map((brand) => (
            <button
              key={brand.brand}
              type="button"
              className={`brand-card${activeBrand === brand.brand ? ' is-active' : ''}`}
              onClick={() => setActiveBrand(brand.brand)}
            >
              {brand.brand}
              <span className="count">{brand.count}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 220 }} />
        ) : devices.length === 0 ? (
          <div className="empty">Không tìm thấy thiết bị phù hợp. Bạn vẫn có thể nhập model trực tiếp ở khu vực tạo độ nhạy.</div>
        ) : (
          <div className="device-table-wrap">
            <table className="device-table">
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col">Hãng</th>
                  <th scope="col">Hệ điều hành</th>
                  <th scope="col">Loại</th>
                  <th scope="col">Màn hình</th>
                  <th scope="col">Tần số quét</th>
                  <th scope="col">Độ phân giải</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr key={device.id}>
                    <td>{device.model}</td>
                    <td>{device.brand}</td>
                    <td>{PLATFORM_LABEL[device.platform]}</td>
                    <td>{CATEGORY_LABEL[device.category]}</td>
                    <td>{device.screenInches}"</td>
                    <td>{device.refreshRate}Hz</td>
                    <td>{device.resolution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="hint" style={{ marginTop: 14 }}>
          Thông số phần cứng trong database là giá trị tham khảo, có thể được quản trị viên chỉnh sửa. Model mới ra mắt
          chưa có trong danh sách vẫn dùng được ngay.
        </p>
      </div>
    </section>
  );
}
