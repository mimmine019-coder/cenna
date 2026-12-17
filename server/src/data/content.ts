/** Default public website copy, editable from the admin dashboard. */
export const DEFAULT_CONTENT = {
  hero: {
    eyebrow: 'FREE FIRE SENSITIVITY ENGINE',
    title: 'Độ nhạy được tính cho đúng thiết bị của bạn.',
    subtitle:
      'Nhập model máy, chọn mức độ nhạy và nhận ngay sáu thông số cùng kích thước nút bắn gợi ý. Không cần lục tìm cấu hình có sẵn của người khác.',
    ctaPrimary: 'TẠO ĐỘ NHẠY NGAY',
    ctaSecondary: 'Xem thiết bị hỗ trợ',
  },
  guide: [
    {
      title: 'Chọn hệ điều hành',
      body: 'iOS hoặc Android — hệ điều hành ảnh hưởng trực tiếp tới cách thuật toán tính thông số.',
    },
    {
      title: 'Chọn loại thiết bị',
      body: 'Điện thoại hay máy tính bảng, vì vùng chạm và kích thước màn hình khác nhau.',
    },
    {
      title: 'Nhập model',
      body: 'Nhập đúng tên máy. Model chưa có trong database vẫn dùng được bằng thuật toán dự phòng.',
    },
    {
      title: 'Chọn mức nhạy & xác nhận',
      body: 'Thấp, trung bình hoặc cao. Hệ thống tính riêng sáu thông số và kích thước nút bắn.',
    },
  ],
  faq: [
    {
      question: 'ĐỎ NHẠY FF có tự đổi cài đặt trong game không?',
      answer:
        'Không. Website chỉ tính và hiển thị thông số. Bạn phải tự nhập vào phần Cài đặt > Độ nhạy trong Free Fire.',
    },
    {
      question: 'Model của tôi không có trong danh sách thì sao?',
      answer:
        'Bạn vẫn tạo được cấu hình. Hệ thống nhận diện hãng và loại thiết bị từ tên model, sau đó dùng giá trị mặc định hợp lý. Bạn có thể nhập thêm kích thước màn hình và tần số quét để kết quả sát hơn.',
    },
    {
      question: 'Thông số này đã được kiểm chứng chưa?',
      answer:
        'Chưa. Đây là kết quả của thuật toán dựa trên thông số thiết bị, chưa được thử nghiệm trên từng máy. Hãy dùng làm điểm xuất phát và chỉnh lại theo cảm giác tay.',
    },
    {
      question: 'Vì sao cùng một model nhưng thông số khác lần trước?',
      answer:
        'Cùng một model, cùng chế độ và cùng thông số phần cứng luôn cho cùng kết quả. Nếu bạn đổi chế độ hoặc bổ sung kích thước màn hình, tần số quét thì kết quả sẽ thay đổi tương ứng.',
    },
    {
      question: 'Có cần tài khoản mới dùng được không?',
      answer:
        'Không. Bạn có thể tạo độ nhạy cơ bản mà không cần đăng nhập. Đăng nhập để lưu cấu hình và xem lại lịch sử.',
    },
    {
      question: 'Thang độ nhạy đang dùng là bao nhiêu?',
      answer:
        'Sáu mục trong Cài đặt > Độ nhạy của Free Fire / Free Fire MAX dùng thang 0–200. Mọi thông số trên website đều nằm trong khoảng này.',
    },
  ],
  disclaimers: [
    'Thông số do thuật toán tạo ra, chưa được kiểm chứng trên từng thiết bị thực tế.',
    'Website không thể tự thay đổi cài đặt bên trong game.',
    'Không liên kết chính thức với Garena hay Free Fire.',
  ],
  hudNote:
    'Kích thước và vị trí nút bắn chỉ là gợi ý. Hãy mở phần chỉnh HUD trong game và kéo lại theo tay của bạn.',
  footerNote: 'ĐỎ NHẠY FF — công cụ tạo độ nhạy Free Fire theo thiết bị.',
};
