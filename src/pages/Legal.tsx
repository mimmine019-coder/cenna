import { Card } from "../components/ui";

export default function Legal() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neon">Chính sách</p>
        <h1 className="text-2xl font-black text-white">Điều khoản &amp; quyền riêng tư</h1>
      </header>

      <Card className="space-y-3 p-5 text-sm leading-relaxed text-slate-300">
        <h2 className="text-base font-bold text-white">1. Tài khoản</h2>
        <p>
          Bạn chịu trách nhiệm bảo mật thông tin đăng nhập CENNA. Mọi giao dịch phát sinh từ tài khoản
          của bạn được xem là do bạn thực hiện. Vui lòng đổi mật khẩu định kỳ và không chia sẻ tài khoản.
        </p>

        <h2 className="text-base font-bold text-white">2. Thanh toán &amp; ví</h2>
        <p>
          Ví CENNA được dùng để thanh toán đơn hàng. Số dư chỉ thay đổi khi admin duyệt yêu cầu nạp
          hoặc khi đơn hàng được thanh toán thành công. Mọi thao tác tiền tệ được xử lý trên máy chủ,
          người dùng không thể tự sửa số dư từ trình duyệt.
        </p>

        <h2 className="text-base font-bold text-white">3. Giao hàng</h2>
        <p>
          ACC game được giao thông tin đăng nhập ngay sau khi thanh toán. KC, Robux và combo được xử lý
          trong vòng 15 phút đến 24 giờ tùy sản phẩm. Nếu sản phẩm lỗi, vui lòng liên hệ hotline trong
          24 giờ để được hỗ trợ đổi hoặc hoàn.
        </p>

        <h2 className="text-base font-bold text-white">4. Dữ liệu cá nhân</h2>
        <p>
          Chúng tôi lưu email, tên hiển thị và lịch sử giao dịch để vận hành tài khoản và hỗ trợ khách
          hàng. Dữ liệu không được bán cho bên thứ ba. Nhà cung cấp hạ tầng xác thực và cơ sở dữ liệu
          xử lý dữ liệu thay mặt CENNA SHOP theo hợp đồng bảo mật.
        </p>

        <h2 className="text-base font-bold text-white">5. Quyền của bạn</h2>
        <p>
          Bạn có thể yêu cầu xem, chỉnh sửa hoặc xoá dữ liệu cá nhân bằng cách liên hệ bộ phận hỗ trợ.
          Một số dữ liệu giao dịch có thể được giữ lại theo yêu cầu kế toán và phòng chống gian lận.
        </p>
      </Card>
    </div>
  );
}
