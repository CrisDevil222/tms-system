# Giải trình Kiến trúc, Triển khai & Tích hợp Tên miền `hunglien.com.vn`

Tài liệu này mô tả chi tiết nguyên lý hoạt động của hệ thống **TMS System**, cơ chế tích hợp giữa mã nguồn – nền tảng – triển khai, và hướng dẫn từng bước gắn tên miền chính thức **`hunglien.com.vn`**.

---

## 1. Nguyên lý hoạt động của Web (Kiến trúc & Luồng dữ liệu)

Hệ thống được xây dựng theo kiến trúc **Full-stack Monolith trên Next.js App Router** (`next@16.3.4`, `react@19.2.8`), gộp chung giao diện người dùng (Frontend) và API nghiệp vụ (Backend) trong một mã nguồn thống nhất.

### 1.1. Tầng Giao diện (Frontend)
- **Định tuyến**: Sử dụng Next.js App Router tại `src/app/(main)/*` cho toàn bộ các phân hệ: Tổng quan, Lô hàng, Điều xe, Ghép xe - Tài xế, Quản lý Cont, Danh mục, Kế toán, Báo cáo, Tài khoản, Changelog.
- **Bảng dữ liệu & Biểu mẫu**:
  - Sử dụng `@tanstack/react-table` kết hợp lưu cấu hình độ rộng cột trên `localStorage`, hỗ trợ lọc đa điều kiện, sắp xếp nhiều tầng và nhập liệu nhanh trực tiếp trên bảng.
  - Biểu mẫu sử dụng `react-hook-form` + `zod` để kiểm tra dữ liệu đầu vào trước khi gửi lên server.
- **Giao tiếp dữ liệu**: Mọi thao tác CRUD gọi trực tiếp các Route Handler nội bộ `/api/*` qua `fetch` (JSON).

### 1.2. Tầng Nghiệp vụ & API (Backend — Route Handlers)
- Nằm tại `src/app/api/**/route.ts`, chạy trên môi trường Node.js Serverless.
- Xử lý:
  - Kiểm tra phiên đăng nhập và phân quyền RBAC (xem/thêm/sửa/xóa theo module, giới hạn khoảng ngày thao tác `D-5` đến `D+7` cho tài khoản thường).
  - Sinh mã nội bộ (`HL_YYMMDD00X`), tách lô hàng độc lập theo số lượng xe/cont, kiểm tra trùng lặp dữ liệu (cảnh báo trùng `SEAL #`).
  - Xuất báo cáo Excel (`xlsx`) và render tài liệu/PDF tại `src/app/api/render-document/route.ts` bằng `puppeteer-core` + `@sparticuz/chromium` (cấu hình `maxDuration: 30`, `memory: 1024` trong `vercel.json`).

### 1.3. Tầng Dữ liệu (Database & ORM)
- **CSDL**: **PostgreSQL** trên **Neon Serverless** (định nghĩa trong `prisma/schema.prisma`).
- **Kết nối**: Sử dụng `Prisma 5.22.0` cùng `@prisma/adapter-neon` và `@neondatabase/serverless` (qua WebSocket `ws` trong `src/lib/prisma.ts`) để tối ưu kết nối trên môi trường Serverless, tránh cạn connection pool.

### 1.4. Xác thực & Bảo mật phiên
- **NextAuth v5** (`next-auth@5.0.0-beta.32`) dùng chiến lược **JWT** (`src/auth.ts`, `src/auth.config.ts`) và mã hóa mật khẩu bằng `bcryptjs`.
- **Middleware** (`src/middleware.ts`): Bảo vệ toàn bộ route ứng dụng, tự động chuyển hướng về `/login` nếu chưa xác thực.
- **Đăng nhập 1 thiết bị / 1 tài khoản**: Mỗi lần đăng nhập sinh một `activeSessionToken` (UUID) mới lưu vào bảng `User` và gắn vào JWT; phiên đăng nhập cũ ở thiết bị khác sẽ tự động mất hiệu lực.

---

## 2. Nguyên lý tích hợp: Mã nguồn — Nền tảng — Triển khai

```text
[Máy phát triển] ──(git push origin main)──► [GitHub: CrisDevil222/tms-system]
                                                        │ Webhook
                                                        ▼
[Neon PostgreSQL] ◄──(DATABASE_URL / SSL)── [Vercel Platform: Build & Runtime]
                                                ├─ prisma generate && next build
                                                ├─ Static Assets (CDN)
                                                └─ Serverless Functions (/api/*)
                                                        ▲
                                                        │ HTTPS
                                             [hunglien.com.vn]
```

### Kiểm tra sẵn sàng trong mã nguồn hiện tại
- `package.json`: `build` đã chạy `prisma generate && next build`; `postinstall` chạy `prisma generate`.
- `next.config.ts`: Đã khai báo `serverExternalPackages: ["puppeteer", "puppeteer-core", "@sparticuz/chromium"]`.
- `src/auth.ts` & `src/auth.config.ts`: Đã bật `trustHost: true` và điều hướng tương đối theo `nextUrl`, không có URL `localhost` hay domain hardcode trong `src/`.

---

## 3. Hướng dẫn tích hợp tên miền `hunglien.com.vn`

### Bước 1: Thêm tên miền trên Vercel
1. Truy cập **Vercel Dashboard** → chọn project → **Settings** → **Domains**.
2. Nhập `hunglien.com.vn` và nhấn **Add** (nên thêm cả `www.hunglien.com.vn` và chọn redirect về `hunglien.com.vn` hoặc ngược lại để thống nhất 1 domain chính).
3. Ghi lại giá trị DNS mà Vercel cung cấp:
   - Tên miền gốc (`@`): bản ghi `A` → `76.76.21.21` (hoặc IP Vercel hiển thị trên màn hình).
   - Tên miền phụ (`www`): bản ghi `CNAME` → `cname.vercel-dns.com`.

### Bước 2: Trỏ DNS tại nhà cung cấp tên miền `.com.vn`
Đăng nhập trang quản trị DNS (Mắt Bão, Nhân Hòa, Tenten, PA Việt Nam hoặc Cloudflare) và tạo đúng 2 bản ghi ở Bước 1:

| Loại (Type) | Tên (Host/Name) | Giá trị (Value/Points to) | TTL |
| :--- | :--- | :--- | :--- |
| `A` | `@` | `76.76.21.21` *(theo Vercel hiển thị)* | Auto / 300 |
| `CNAME` | `www` | `cname.vercel-dns.com` | Auto / 300 |

> **Lưu ý nếu dùng Cloudflare DNS**:
> - Lúc mới trỏ tên miền, đặt trạng thái **DNS only (mây xám)** để Vercel xác thực và cấp SSL tự động nhanh nhất.
> - Nếu bật **Proxied (mây cam)** sau đó, bắt buộc cấu hình **SSL/TLS → Full (strict)** trên Cloudflare để tránh lỗi vòng lặp chuyển hướng.

### Bước 3: Cấu hình Biến môi trường Production trên Vercel
Vào **Vercel Project → Settings → Environment Variables** (chọn môi trường `Production`), đảm bảo có đủ:
- `DATABASE_URL`: Chuỗi kết nối Neon PostgreSQL bản Production (có `?sslmode=require`).
- `AUTH_SECRET`: Chuỗi bí mật ngẫu nhiên cố định dùng ký JWT NextAuth.
- `AUTH_URL`: Đặt giá trị `https://hunglien.com.vn`.

Sau khi lưu biến môi trường, vào tab **Deployments** và chọn **Redeploy** bản Production mới nhất để áp dụng.

### Bước 4: Checklist nghiệm thu sau khi gắn tên miền
1. Kiểm tra trên Vercel Domains hiển thị trạng thái **Valid Configuration** và đã cấp SSL.
2. Truy cập `https://hunglien.com.vn` và `http://hunglien.com.vn` → tự động chuyển sang HTTPS hợp lệ.
3. Đăng nhập tài khoản Admin & nhân viên → kiểm tra cookie phiên, phân quyền RBAC, và cơ chế đăng nhập 1 thiết bị.
4. Thao tác tạo/sửa/xóa lô hàng, gán xe ở Điều xe → xác nhận đồng bộ bình thường với Neon PostgreSQL.
5. Kiểm tra xuất Excel và render PDF (`/api/render-document`).
