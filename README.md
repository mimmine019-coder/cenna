# ĐỎ NHẠY FF

Website tạo **cấu hình độ nhạy Free Fire / Free Fire MAX** tự động theo thiết bị: người dùng chọn hệ điều hành, loại máy, nhập model, chọn mức độ nhạy — hệ thống tính sáu thông số (thang 0–200), kích thước nút bắn và bố cục HUD gợi ý.

Không liên kết chính thức với Garena. Website **không** thể tự thay đổi cài đặt bên trong game.

## Tính năng

- **Trang chủ**: giới thiệu, hướng dẫn 4 bước, khu vực tạo độ nhạy, danh sách thiết bị, HUD 2–5 ngón, FAQ.
- **Generator 4 bước**: hệ điều hành → loại thiết bị → model → mức độ nhạy, kèm gợi ý model và thông số bổ sung (inch, Hz).
- **Thuật toán riêng** (`server/src/sensitivity`): nhận diện thiết bị (database → suy luận từ tên → giá trị người dùng nhập), tính điểm năng lực thiết bị, sinh sáu thông số và kích thước nút bắn độc lập. Không random.
- **Kết quả**: sáu thanh điều chỉnh + nút tăng/giảm, sao chép tất cả, tạo lại biến thể, chỉnh tay, lưu cấu hình.
- **Tài khoản**: đăng ký/đăng nhập/đăng xuất, hồ sơ, lịch sử tạo, cấu hình đã lưu + yêu thích, xóa.
- **Admin dashboard**: thống kê, quản lý người dùng, CRUD thiết bị, sửa preset thấp/trung bình/cao, trọng số thuật toán, nội dung website, log lỗi. Quyền admin kiểm tra ở server (`requireAdmin`).
- **Khách** vẫn tạo được độ nhạy cơ bản; đăng nhập chỉ cần khi lưu/lịch sử.

## Kiến trúc

```
server/                     Express + TypeScript (ESM, tsx)
  src/env.ts                validate biến môi trường (zod), fail fast
  src/db.ts                 pg pool + helper
  src/auth.ts               JWT httpOnly cookie, requireAuth/requireAdmin
  src/sensitivity/
    types.ts                kiểu dữ liệu, 6 slider, thang 0–200
    presets.ts              preset mặc định + trọng số thuật toán
    catalog.ts              chuẩn hóa tên, nhận diện hãng/loại, suy luận thông số
    engine.ts               resolveDevice + generateConfig (deterministic)
    hud.ts                  bố cục HUD 2–5 ngón
  src/routes/               auth, devices, sensitivity, configs, content, admin
  src/db/schema.sql         schema idempotent
  src/db/seed.ts            seed thiết bị, preset, nội dung, admin
web/                        React 18 + TypeScript + Vite
  src/components/           Layout, Generator, ResultCard, HudPreview, HUD, Devices, FAQ
  src/components/admin/     6 tab của dashboard
  src/pages/                Home, AuthPage, Account, Admin, NotFound
  src/styles.css            design system (dark premium, burgundy)
```

- Frontend và backend tách riêng; Vite proxy `/api` → `http://api:4000` (single origin, cookie hoạt động).
- Validation bằng zod ở mọi endpoint ghi dữ liệu; lỗi 5xx được ghi vào `error_logs` và hiển thị trong admin.
- Mật khẩu hash bằng bcrypt; phiên là JWT trong cookie `httpOnly`, `sameSite=lax`, `secure` khi production.

## Chạy trong sandbox (compose)

```bash
docker compose -f docker-compose.base44.yml up -d --build
docker compose -f docker-compose.base44.yml ps
docker compose -f docker-compose.base44.yml logs -f api
```

- `db` (Postgres 16) → `migrate` (schema + seed, chạy một lần) → `api` (:4000, nội bộ) → `web` (:5173 → host **3000**).
- Biến môi trường: `.env.base44-defaults` (giá trị dev) rồi `/run/base44/app.env` (secret thật, ghi đè).

## Tài khoản admin mặc định (dev)

- Email: `admin@dodenhyff.dev`
- Mật khẩu: `Dodenhyff2026!`

Đổi bằng biến `ADMIN_EMAIL` / `ADMIN_PASSWORD` trước khi deploy thật. Seed chỉ nâng quyền `admin`, không ghi đè mật khẩu đã đổi trong ứng dụng.

## Thuật toán (tóm tắt)

1. **Chuẩn hóa & khớp**: tên model được chuẩn hóa, so khớp với `devices` (model + alias, có trừ điểm khi lệch hậu tố Pro/Max/Ultra…). Ngưỡng khớp 0.72.
2. **Dự phòng**: nhận diện hãng theo từ khóa, suy luận inch/Hz/chip tier từ tên (Pro, Ultra, Mini, Lite, Note…), cờ `confidence` thấp và `notes` nói rõ giá trị nào là ước tính.
3. **Điểm thiết bị** (0–1): điểm gốc theo loại máy + tần số quét + kích thước màn hình + chip tier + điều chỉnh iOS; thiết bị độ tin cậy thấp được kéo về giữa.
4. **Sáu thông số**: `base` của preset + độ lệch theo điểm thiết bị × trọng số riêng từng slider + hiệu chỉnh nhỏ **deterministic** theo dấu vân tay thiết bị (model + inch + Hz + preset + biến thể), rồi kẹp trong dải `bands` của preset (0–200).
5. **Nút bắn**: công thức riêng theo inch, Hz, loại máy và preset — **không** mặc định "nhạy cao = nút to" (máy tính bảng ở chế độ cao bị giới hạn kích thước, màn hình nhỏ ở chế độ thấp có sàn tối thiểu).
6. **HUD**: số ngón gợi ý theo preset (+1 cho máy tính bảng), kèm bố cục 2–5 ngón.

Mọi thông số đều **chưa được kiểm chứng trên thiết bị thực tế** — giao diện nói rõ điều này.

## API chính

| Method | Endpoint | Ghi chú |
| --- | --- | --- |
| GET | `/api/health` | health check |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | cookie phiên |
| GET/PATCH | `/api/auth/me` | hồ sơ |
| GET | `/api/devices`, `/api/devices/brands`, `/api/devices/suggest` | public |
| GET | `/api/sensitivity/presets`, `/api/sensitivity/hud` | public |
| POST | `/api/sensitivity/generate` | public (lưu lịch sử nếu đã đăng nhập) |
| GET/DELETE | `/api/sensitivity/history[/:id]` | cần đăng nhập |
| GET/POST/PATCH/DELETE | `/api/configs[/:id]` | cần đăng nhập, chỉ dữ liệu của mình |
| GET | `/api/content` | nội dung public |
| — | `/api/admin/*` | chỉ admin |

## Kiểm tra nhanh

```bash
curl -s localhost:3000/ | head -5
curl -s -X POST localhost:3000/api/sensitivity/generate \
  -H 'content-type: application/json' \
  -d '{"platform":"android","category":"phone","model":"Galaxy S26 Ultra","preset":"high"}'
```
