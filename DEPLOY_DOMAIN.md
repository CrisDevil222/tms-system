# Giải trình Kiến trúc, Triển khai & Tích hợp Tên miền `hunglien.com.vn`

Tài liệu này giải thích dễ hiểu cách hệ thống **TMS System** vận hành, cách mã nguồn kết nối với nền tảng triển khai, và hướng dẫn từng bước gắn tên miền **`hunglien.com.vn`** (kèm các lưu ý thực tế để tránh lỗi hay gặp).

---

## 1. Giải thích nhanh (cho người quản trị / gắn tên miền)

- **Website chạy ở đâu?** Giao diện và toàn bộ API xử lý chạy trên nền tảng đám mây **Vercel** — không cần thuê máy chủ riêng (VPS) hay cài đặt thủ công trên server.
- **Dữ liệu lưu ở đâu?** Toàn bộ dữ liệu Lô hàng, Điều xe, Khách hàng, Tài khoản... nằm tách biệt trên **Neon PostgreSQL**. Khi cập nhật code mới hoặc đổi tên miền, **dữ liệu không bị ảnh hưởng**.
- **Khi gắn tên miền `hunglien.com.vn`**: Bạn chỉ cần trỏ DNS tên miền về Vercel. Vercel tự động cấp chứng chỉ bảo mật **HTTPS (SSL)** và gia hạn định kỳ.

---

## 2. Kiến trúc kỹ thuật (cho Developer)

Hệ thống dùng kiến trúc **Full-stack Monolith trên Next.js App Router** (`next@16.3.4`, `react@19.2.8`):

- **Tầng Giao diện (`src/app/(main)/*`)**:
  - Bảng dữ liệu dùng `@tanstack/react-table` (lưu độ rộng cột vào `localStorage`, lọc đa điều kiện, sắp xếp nhiều tầng, nhập nhanh trực tiếp trên bảng).
  - Form nhập liệu dùng `react-hook-form` + `zod`.
- **Tầng API (`src/app/api/**/route.ts`)**:
  - Chạy Serverless Functions trên Node.js; kiểm tra phân quyền RBAC, giới hạn khoảng ngày thao tác (`D-5` đến `D+7` với tài khoản thường), sinh mã nội bộ `HL_YYMMDD00X`, cảnh báo trùng `SEAL #`.
  - Xuất Excel (`xlsx`) và render tài liệu PDF tại `src/app/api/render-document/route.ts` bằng `puppeteer-core` + `@sparticuz/chromium` (cấu hình `maxDuration: 30`, `memory: 1024` trong `vercel.json`).
- **Tầng Dữ liệu (`src/lib/prisma.ts`, `prisma/schema.prisma`)**:
  - Kết nối **Neon PostgreSQL** qua `Prisma 5.22.0` + `@prisma/adapter-neon` + `@neondatabase/serverless` (`ws` WebSocket) để tối ưu kết nối Serverless.
- **Xác thực & Bảo mật phiên (`src/auth.ts`, `src/auth.config.ts`, `src/middleware.ts`)**:
  - Dùng **NextAuth v5** (JWT) + `bcryptjs`.
  - **1 tài khoản / 1 thiết bị**: Mỗi lần đăng nhập sinh một `activeSessionToken` (UUID) mới lưu vào bảng `User`; đăng nhập ở thiết bị khác sẽ tự động làm phiên cũ hết hiệu lực.

---

## 3. Nguyên lý tích hợp: Mã nguồn — Nền tảng — Triển khai

```text
[Máy phát triển] ──(git push origin main)──► [GitHub: CrisDevil222/tms-system]
                                                        │ Webhook tự động
                                                        ▼
[Neon PostgreSQL] ◄──(DATABASE_URL / SSL)── [Vercel Platform: Build & Runtime]
                                                ├─ prisma generate && next build
                                                ├─ Static Assets (CDN)
                                                └─ Serverless Functions (/api/*)
                                                        ▲
                                                        │ HTTPS
                                             [hunglien.com.vn]
```

### Kiểm tra sẵn sàng trong mã nguồn
- `package.json`: `build` đã gồm `prisma generate && next build`; `postinstall` tự chạy `prisma generate`.
- `next.config.ts`: Đã khai báo `serverExternalPackages: ["puppeteer", "puppeteer-core", "@sparticuz/chromium"]`.
- `src/auth.ts` & `src/auth.config.ts`: Đã bật `trustHost: true` và điều hướng tương đối theo `nextUrl`, không có URL `localhost` hay domain hardcode trong `src/`.

---

## 4. Hướng dẫn triển khai & tích hợp tên miền `hunglien.com.vn`

### Bước 1: Tạo Project trên Vercel & chạy thử trên link tạm
1. Đăng nhập **Vercel** → **Add New → Project** → chọn repository `CrisDevil222/tms-system`.
2. Giữ nguyên Framework `Next.js` và Build Command mặc định.
3. Trong mục **Environment Variables**, thêm 2 biến sau (chọn `Production`):
   - `DATABASE_URL`: Chuỗi kết nối Neon PostgreSQL **bản Production** (có `?sslmode=require`).
     - ⚠️ **Lưu ý quan trọng**: Nên tạo Database/Branch **riêng** trên Neon cho Production và Dev/Local. Tránh dùng chung 1 `DATABASE_URL` vì thao tác test ở máy cá nhân có thể sửa/xóa nhầm dữ liệu thật.
     - Nếu là Database Production mới tinh chưa có bảng, chạy `npx prisma db push` (với `DATABASE_URL` trỏ vào DB đó) trước khi mở web.
   - `AUTH_SECRET`: Chuỗi bí mật ngẫu nhiên để ký JWT. Tạo nhanh bằng lệnh sau trên terminal:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
4. Nhấn **Deploy** và kiểm tra web chạy thử trên link tạm `*.vercel.app`.
   - 💡 **Mẹo tránh lỗi**: Trong lúc test trên `*.vercel.app` và chưa trỏ DNS xong, **chưa cần** thêm biến `AUTH_URL`. Vì `trustHost: true` đã bật sẵn, NextAuth sẽ tự nhận đúng host đang truy cập.

### Bước 2: Khai báo tên miền trên Vercel
1. Vào **Project → Settings → Domains**.
2. Thêm `hunglien.com.vn` và `www.hunglien.com.vn` (nên chọn cấu hình redirect `www.hunglien.com.vn` → `hunglien.com.vn` hoặc ngược lại để thống nhất một URL).
3. Ghi lại **đúng** các giá trị bản ghi DNS mà màn hình **Vercel Domains** hiển thị cho project của bạn (Vercel có thể cấp `76.76.21.21` / `cname.vercel-dns.com` hoặc IP/CNAME riêng theo từng project).

### Bước 3: Trỏ DNS tại nhà cung cấp tên miền `.com.vn`
Đăng nhập trang quản trị DNS (Mắt Bão, Nhân Hòa, Tenten, PA Việt Nam hoặc Cloudflare):

1. **Xóa hoặc sửa các bản ghi `A` / `CNAME` cũ** đang trỏ cho `@` hoặc `www` (nếu tên miền từng trỏ về website cũ hoặc trang giữ chỗ) để tránh xung đột không cấp được SSL.
2. Tạo 2 bản ghi theo đúng giá trị Vercel hiển thị ở Bước 2:

| Loại (Type) | Tên (Host/Name) | Giá trị (Value/Points to) | Ghi chú |
| :--- | :--- | :--- | :--- |
| `A` | `@` *(hoặc để trống / `hunglien.com.vn` tùy giao diện VN)* | IP hiển thị trên Vercel *(thường `76.76.21.21`)* | Trỏ domain chính |
| `CNAME` | `www` | Giá trị CNAME hiển thị trên Vercel *(vd: `cname.vercel-dns.com`)* | Trỏ subdomain `www` |

> **Lưu ý riêng nếu dùng Cloudflare DNS**:
> - Ban đầu đặt trạng thái **DNS only (mây xám)** để Vercel xác thực và cấp SSL thuận lợi nhất.
> - Nếu bật **Proxied (mây cam)** sau đó, bắt buộc đặt **SSL/TLS → Full (strict)** trên Cloudflare để tránh lỗi vòng lặp chuyển hướng (`ERR_TOO_MANY_REDIRECTS`).

### Bước 4: Khóa `AUTH_URL` & Nghiệm thu
1. Chờ DNS lan truyền (thường 5–30 phút) đến khi Vercel Domains báo **Valid Configuration** và đã cấp SSL.
2. Vào **Vercel → Settings → Environment Variables (Production)**, thêm biến:
   - `AUTH_URL` = `https://hunglien.com.vn`
3. Vào tab **Deployments** → **Redeploy** bản Production mới nhất để áp dụng biến môi trường.
4. Kiểm tra nghiệm thu:
   - Truy cập `https://hunglien.com.vn` và `http://hunglien.com.vn` → tự động chuyển sang HTTPS hợp lệ.
   - Đăng nhập Admin & nhân viên → kiểm tra cookie phiên, phân quyền RBAC và tính năng đăng nhập 1 thiết bị.
   - Thao tác CRUD Lô hàng / Điều xe → xác nhận đồng bộ Neon PostgreSQL.
   - Thử xuất Excel và render PDF (`/api/render-document`).
