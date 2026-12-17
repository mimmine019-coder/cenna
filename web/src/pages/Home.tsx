import DeviceDirectory from '../components/DeviceDirectory';
import Faq from '../components/Faq';
import Generator from '../components/Generator';
import HudSection from '../components/HudSection';
import { useSiteContent } from '../lib/useSiteContent';

const scrollTo = (id: string): void => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export default function Home() {
  const { content, error } = useSiteContent();

  if (!content) {
    return (
      <div className="container" style={{ padding: '96px 0' }}>
        {error ? (
          <div className="notice is-accent">{error} Vui lòng tải lại trang để thử lại.</div>
        ) : (
          <div className="skeleton" style={{ height: 420 }} />
        )}
      </div>
    );
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">{content.hero.eyebrow}</span>
            <h1 className="hero-title">{content.hero.title}</h1>
            <p className="hero-sub">{content.hero.subtitle}</p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => scrollTo('tao-do-nhay')}>
                {content.hero.ctaPrimary}
              </button>
              <button type="button" className="btn btn-ghost btn-lg" onClick={() => scrollTo('thiet-bi')}>
                {content.hero.ctaSecondary}
              </button>
            </div>
            <div className="hero-stats">
              <div>
                <div className="stat-value">6</div>
                <div className="stat-label">Thông số độ nhạy</div>
              </div>
              <div>
                <div className="stat-value">0–200</div>
                <div className="stat-label">Thang trong game</div>
              </div>
              <div>
                <div className="stat-value">3</div>
                <div className="stat-label">Mức độ nhạy</div>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="phone-mock">
              <div className="mock-map" />
              <span className="mock-label">HUD · 4 ngón</span>
              <span className="hud-dot" style={{ left: '20%', top: '72%', width: '33%', aspectRatio: '1 / 1' }}>
                1
              </span>
              <span className="hud-dot is-primary" style={{ left: '76%', top: '64%', width: '26%', aspectRatio: '1 / 1' }}>
                BẮN
              </span>
              <span className="hud-dot" style={{ left: '56%', top: '84%', width: '16%', aspectRatio: '1 / 1' }}>
                3
              </span>
              <span className="hud-dot" style={{ left: '88%', top: '44%', width: '16%', aspectRatio: '1 / 1' }}>
                4
              </span>
            </div>
            <div className="float-card top">
              <span className="float-title">Nhìn xung quanh</span>
              <div className="float-row">
                <span>General</span>
                <strong>184</strong>
              </div>
              <div className="float-row">
                <span>Red Dot</span>
                <strong>176</strong>
              </div>
            </div>
            <div className="float-card bottom">
              <span className="float-title">Nút bắn đề xuất</span>
              <div className="float-row">
                <span>Kích thước</span>
                <strong>58%</strong>
              </div>
              <div className="float-row">
                <span>Vị trí</span>
                <strong>Phải dưới</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="huong-dan" className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2 className="section-title">Bốn bước để có cấu hình</h2>
            <p className="section-sub">
              Mỗi bước thu hẹp dữ liệu đầu vào của thuật toán: hệ điều hành, loại thiết bị, model và mức độ nhạy bạn
              muốn.
            </p>
          </div>
          <div className="step-grid">
            {content.guide.map((step, index) => (
              <article key={step.title} className="step-card">
                <span className="step-index">{String(index + 1).padStart(2, '0')}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Generator />

      <HudSection note={content.hudNote} />

      <DeviceDirectory />

      <Faq items={content.faq} />

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div
            className="card"
            style={{
              padding: '32px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 20,
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ maxWidth: '58ch' }}>
              <h2 className="section-title" style={{ fontSize: '1.5rem' }}>
                Sẵn sàng tạo độ nhạy?
              </h2>
              <p className="section-sub" style={{ marginTop: 8 }}>
                Chọn hệ điều hành, model máy và mức độ nhạy — kết quả gồm sáu thông số cùng kích thước nút bắn gợi ý.
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => scrollTo('tao-do-nhay')}>
              Tạo độ nhạy ngay
            </button>
          </div>

          <ul className="disclaimer-list" style={{ marginTop: 20 }}>
            {content.disclaimers.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
