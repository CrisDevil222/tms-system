# Hệ thống quản lý vận tải (TMS System)

Hệ thống TMS (Transport Management System) là một ứng dụng quản lý giao nhận vận tải toàn diện dành cho các doanh nghiệp logistics/vận tải. Hệ thống hỗ trợ quản lý lệnh điều xe, tài xế, rơ-mooc, khách hàng, tỷ giá, cùng hệ thống phân quyền (RBAC) chi tiết.

## 🚀 Hướng dẫn cài đặt cho Builder/Developer

Dự án này sử dụng **Next.js 14+ (App Router)** và **Prisma ORM** với **SQLite**. Để chạy dự án một cách trơn tru trên máy cá nhân, vui lòng làm theo các bước dưới đây để tránh các lỗi thường gặp về môi trường và cơ sở dữ liệu.

### Bước 1: Yêu cầu môi trường
- [Node.js](https://nodejs.org/en/) (khuyến nghị phiên bản 18.17.0 trở lên).
- Tùy chọn: Git để clone source code.

### Bước 2: Clone & Cài đặt Dependencies
```bash
# 1. Mở terminal và clone (hoặc giải nén) dự án
git clone https://github.com/CrisDevil222/tms-system.git
cd tms-system

# 2. Cài đặt các gói thư viện (nếu npm lỗi, thử chạy với flag --legacy-peer-deps)
npm install
```

### Bước 3: Cấu hình biến môi trường
Tạo một file `.env` ở thư mục gốc của dự án (cùng cấp với `package.json`) và thiết lập các biến sau:
```env
# File: .env
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="your-super-secret-key-change-this-in-production"
NEXTAUTH_URL="http://localhost:3000"
```
*(Lưu ý: `NEXTAUTH_SECRET` phải có giá trị bất kỳ để thư viện NextAuth hoạt động đúng, nếu thiếu sẽ gây lỗi 500 khi đăng nhập).*

### Bước 4: Khởi tạo Database với Prisma
Hệ thống dùng SQLite nên database được lưu trực tiếp dưới dạng một file (`dev.db`). Bạn cần đẩy cấu trúc schema và khởi tạo data mẫu:
```bash
# 1. Đẩy cấu trúc bảng (schema) xuống SQLite
npx prisma db push

# 2. Sinh ra Prisma Client mới nhất để map với code của bạn
npx prisma generate

# 3. Seed dữ liệu mặc định (Admin, Quyền, Dữ liệu mẫu...)
npx prisma db seed
```
*(**Mẹo xử lý lỗi Prisma**: Nếu gặp lỗi kiểu như file `.dll` bị khóa (EBUSY) trên Windows khi chạy `prisma db push`, hãy tắt trình khởi chạy server (Ctrl+C), xóa thư mục `.next` nếu cần, rồi chạy lại lệnh push).*

### Bước 5: Chạy dự án
```bash
npm run dev
```
Truy cập [http://localhost:3000](http://localhost:3000) trên trình duyệt.

---

## 🔐 Tài khoản thử nghiệm (Test Accounts)

Sau khi chạy lệnh `seed` thành công, hệ thống đã tự động tạo sẵn các tài khoản để bạn có thể test phân quyền:

1. **Tài khoản Admin (Toàn quyền)**
   - Email: `admin@demo.com`
   - Mật khẩu: `Admin@123`

2. **Tài khoản Kế toán (Bị hạn chế quyền)**
   - Email: `ketoan@demo.com`
   - Mật khẩu: `Ketoan@123`

*(**Mẹo**: Sử dụng 2 trình duyệt khác nhau hoặc trình duyệt ẩn danh để test tương tác ẩn/hiện menu giữa tài khoản Admin và Kế toán).*

## ⚠️ Khắc phục các lỗi phổ biến (Troubleshooting)

1. **Lỗi "Cannot read properties of undefined (reading 'xxx')" khi gọi API:**
   - Đảm bảo bạn đã chạy `npx prisma generate` sau mỗi lần git pull mã nguồn mới về có chứa thay đổi trong `schema.prisma`.
2. **Lỗi Đăng nhập báo lỗi hoặc văng ra ngoài:**
   - Kiểm tra xem file `.env` của bạn có biến `NEXTAUTH_SECRET` chưa. NextAuth yêu cầu bắt buộc phải có biến này ở môi trường dev.
3. **Lỗi Mojibake (chữ tiếng Việt hiển thị thành ký tự lạ như ThÃªm):**
   - Đảm bảo IDE (như VSCode) của bạn luôn lưu file ở định dạng **UTF-8**. Tránh mở file bằng Notepad mặc định cũ trên một số bản Windows cũ.
4. **Build lỗi "Type error: Route handler has invalid parameters":**
   - Next.js 15 và các bản 14.x mới áp dụng kiểu `Promise` cho `params` của Route Handlers. Đây là cảnh báo TypeScript có thể bỏ qua trong lúc dev, nhưng nếu cần build (`npm run build`), bạn có thể tham khảo chỉnh sửa type cho `{ params: { id: string } }`.

5. **Lỗi "'next' is not recognized as an internal or external command":**
   - Lỗi này xảy ra khi bạn tải mã nguồn về nhưng quên chạy lệnh `npm install`. Hãy chạy lệnh `npm install` ở **Bước 2** để cài đặt các thư viện lõi của dự án trước khi chạy `npm run dev`.

6. **Lỗi "[auth][error] CredentialsSignin" khi đăng nhập tài khoản Admin:**
   - Lỗi này xuất hiện nếu bạn nhập đúng `admin@demo.com` và `Admin@123` nhưng vẫn bị báo sai tài khoản. Nguyên nhân là do database của bạn đang **trống**, chưa có tài khoản nào được tạo.
   - **Cách khắc phục:** Đảm bảo bạn đã chạy lệnh `npx prisma db seed` (Ở Bước 4). Lệnh này sẽ tự động khởi tạo tài khoản Admin và Kế toán mặc định vào trong CSDL cho bạn.
