import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { HudLayout } from '../types';
import HudPreview from './HudPreview';

interface HudSectionProps {
  note?: string;
}

export default function HudSection({ note }: HudSectionProps) {
  const [layouts, setLayouts] = useState<HudLayout[]>([]);
  const [activeFingers, setActiveFingers] = useState(4);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ layouts: HudLayout[] }>('/sensitivity/hud')
      .then((response) => setLayouts(response.layouts))
      .catch(() => setError('Không tải được dữ liệu HUD.'));
  }, []);

  const layout = layouts.find((item) => item.fingerCount === activeFingers) ?? layouts[0];

  return (
    <section id="hud" className="section">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">HUD & FIRE BUTTON</span>
          <h2 className="section-title">Nút bắn và bố cục HUD gợi ý</h2>
          <p className="section-sub">
            Kích thước nút bắn, vị trí đề xuất và bố cục 2–5 ngón. Đây là gợi ý để bạn chỉnh trong phần HUD của game —
            website không thể thay đổi cài đặt bên trong Free Fire.
          </p>
        </div>

        <div className="hud-wrap">
          <div>
            <div className="hud-tabs" role="tablist" aria-label="Bố cục HUD theo số ngón">
              {[2, 3, 4, 5].map((fingers) => (
                <button
                  key={fingers}
                  type="button"
                  role="tab"
                  aria-selected={activeFingers === fingers}
                  className={`hud-tab${activeFingers === fingers ? ' is-active' : ''}`}
                  onClick={() => setActiveFingers(fingers)}
                >
                  HUD {fingers} ngón
                </button>
              ))}
            </div>
            {error ? (
              <div className="empty">{error}</div>
            ) : layout ? (
              <HudPreview layout={layout} />
            ) : (
              <div className="skeleton" style={{ height: 320 }} />
            )}
          </div>

          <div>
            <div className="panel">
              <h3>Vị trí nút bắn</h3>
              <ul className="hud-legend">
                <li>
                  <span className="hud-swatch" aria-hidden="true" />
                  Nút bắn chính đặt ở góc phải dưới, nơi ngón cái phải với tới tự nhiên.
                </li>
                <li>
                  <span className="hud-swatch" aria-hidden="true" />
                  Cần di chuyển ở góc trái dưới, kích thước lớn hơn để không trượt ngón.
                </li>
                <li>
                  <span className="hud-swatch" aria-hidden="true" />
                  Nút phụ (ngồi, nhảy, ngắm) xếp dọc theo cạnh phải để ngón trỏ xử lý.
                </li>
              </ul>
              {layout ? <p className="hint" style={{ marginTop: 12 }}>{layout.note}</p> : null}
              {note ? <p className="hint" style={{ marginTop: 10 }}>{note}</p> : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
