RESET PROJECT – BUILD ĐỎ NHẠY FF FROM SCRATCH

Tôi muốn xóa toàn bộ source code và giao diện của dự án hiện tại để xây dựng một dự án hoàn toàn mới mang tên ĐỎ NHẠY FF.

1. Xóa dự án cũ

* Kiểm tra toàn bộ cấu trúc repository.
* Sao lưu trạng thái hiện tại trước khi thay đổi.
* Xóa các file source code, component, giao diện, chức năng và logic của dự án cũ.
* Không giữ lại các chức năng hoặc giao diện cũ.
* Không xóa thư mục .git.
* Giữ kết nối repository GitHub, remote và branch hiện tại.
* Chỉ giữ lại những file cấu hình cần thiết sau khi kiểm tra khả năng tương thích.

2. Xây dựng dự án mới

Tên: ĐỎ NHẠY FF.

Xây dựng website tạo độ nhạy Free Fire tự động với đầy đủ chức năng:

* Giao diện Gaming Esports Dark Premium.
* Màu chủ đạo #790B13, #0D0D0F, #FFF0DC.
* Hỗ trợ iOS và Android.
* Hỗ trợ iPhone, iPad, Android Phone và Android Tablet.
* Cho phép nhập mọi model thiết bị, kể cả thiết bị mới.
* Ba chế độ: Độ nhạy thấp, trung bình và cao.
* Tự động tính sáu thông số độ nhạy.
* Đề xuất kích thước nút bắn.
* Cho phép chỉnh sửa từng thông số.
* Có chức năng sao chép và lưu cấu hình.
* Responsive trên điện thoại, tablet và máy tính.

3. Yêu cầu kỹ thuật

* Xây dựng source code hoàn chỉnh.
* Sử dụng React, TypeScript và Vite.
* Tổ chức component và thư mục rõ ràng.
* Không sử dụng dữ liệu ngẫu nhiên.
* Không tạo nút bấm giả.
* Không để import thiếu module.
* Không để lỗi TypeScript.
* Kiểm tra tất cả chức năng.

4. Kiểm tra và hoàn thành

* Chạy npm install nếu cần.
* Chạy npm run build.
* Tự sửa tất cả lỗi phát sinh.
* Kiểm tra website hoạt động.
* Không push code khi chưa được tôi xác nhận.

Hãy thực hiện trực tiếp, không chỉ đưa hướng dẫn hoặc ví dụ code.

Mục tiêu: Một dự án ĐỎ NHẠY FF hoàn toàn mới, sạch, ổn định và sẵn sàng triển khai lên v0.import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    host: true,
    port: 5173
  },

  preview: {
    host: true,
    port: 4173
  }
});