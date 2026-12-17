import { ArrowDown, ShieldCheck, Sparkles } from 'lucide-react'

export function HeroSection() {
  return (
    <header className="hero" id="top">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-copy">
        <div className="eyebrow"><Sparkles size={15} /> Gaming config studio</div>
        <h1>TẠO ĐỘ NHẠY<br /><span>FREE FIRE.</span></h1>
        <p>Tìm điểm khởi đầu độ nhạy phù hợp với thiết bị và phong cách chơi của bạn. Tinh chỉnh, lưu lại và mang vào trận.</p>
        <a className="primary-button" href="#generator">BẮT ĐẦU NGAY <ArrowDown size={18} /></a>
        <div className="trust-row"><ShieldCheck size={17} /> Không cần đăng nhập · Xử lý trên thiết bị</div>
      </div>
      <div className="hero-panel">
        <div className="crosshair-core" />
        <div className="stat"><span>6</span><small>Thông số chính</small></div>
        <div className="stat second"><span>0–200</span><small>Dải tinh chỉnh</small></div>
      </div>
    </header>
  )
}
