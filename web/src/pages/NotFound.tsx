import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container" style={{ padding: '120px 24px', textAlign: 'center' }}>
      <span className="eyebrow">404</span>
      <h1 className="section-title" style={{ margin: '14px 0' }}>
        Trang này không tồn tại
      </h1>
      <p className="section-sub" style={{ margin: '0 auto 24px' }}>
        Đường dẫn bạn mở không có trong website. Quay về trang chủ để tạo độ nhạy.
      </p>
      <Link className="btn btn-primary" to="/">
        Về trang chủ
      </Link>
    </div>
  );
}
