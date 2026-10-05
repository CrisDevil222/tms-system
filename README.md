# Hệ thống Quản Lý Vận Tải (TMS System)

Hệ thống TMS (Transport Management System) là một ứng dụng quản lý giao nhận vận tải toàn diện dành cho các doanh nghiệp logistics/vận tải. Hệ thống hỗ trợ quản lý lệnh điều xe, tài xế, rơ-mooc, khách hàng, tỷ giá, cùng hệ thống phân quyền (RBAC) chi tiết.

## 🚀 Hướng dẫn cài đặt cho Builder/Developer

Dự án này sử dụng **Next.js 14+ (App Router)** và **Prisma ORM** với **PostgreSQL (Neon Cloud)**. Để chạy dự án một cách trơn tru trên máy cá nhân, vui lòng làm theo các bước dưới đây.

### Bước 1: Yêu cầu môi trường
- [Node.js](https://nodejs.org/en/) (khuyên nghị phiên bản 18.17.0 trở lên).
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
AUTH_SECRET="86f88e10bdeabe72c67b5283a39867415d87a51302623d5afd54b6f584603441"
DATABASE_URL="postgresql://<CHÈN_CHUỖI_KẾT_NỐI_NEON_TẠI_ĐÂY>?sslmode=require&pgbouncer=true"
```
*(Lưu ý: AUTH_SECRET bắt buộc phải có để tính năng Đăng nhập hoạt động. DATABASE_URL hãy lấy từ Admin dự án để đồng bộ chung 1 cơ sở dữ liệu trên Neon).*

### Bước 4: Đồng bộ cấu trúc Database và Chạy dự án (Chia sẻ cho Team)
Hệ thống của chúng ta hiện tại sử dụng chung Database trên Cloud (Neon). Từ giờ mọi người đều có thể làm việc trên cùng một cơ sở dữ liệu theo thời gian thực (ai sửa gì máy kia cũng thấy).

Mọi người làm đúng theo các bước sau để chạy dự án:

1. **Đồng bộ cấu trúc Database:** Mở Terminal lên, chạy lệnh sau để máy tính nhận diện cấu trúc database trên Cloud:
   ```bash
   npx prisma generate
   ```
2. **Chạy server phát triển:**
   ```bash
   npm run dev
   ```
Truy cập [http://localhost:3000](http://localhost:3000) trên trình duyệt.

*(Lưu ý: Bạn không cần phải chạy lệnh `npx prisma db seed` nữa vì dữ liệu đã được đẩy sẵn lên Cloud, chỉ cần vào web là có thể xem và thao tác chung ngay lập tức!)*

---

## 👥 Tài khoản thử nghiệm (Test Accounts)

Sau khi chạy dự án, hệ thống đã có sẵn các tài khoản để bạn test phân quyền:

1. **Tài khoản Admin (Toàn quyền)**
   - Email: `admin@demo.com`
   - Mật khẩu: `Admin@123`

2. **Tài khoản Kế toán (Bị hạn chế quyền)**
   - Email: `ketoan@demo.com`
   - Mật khẩu: `Ketoan@123`

*(Mẹo: Sử dụng 2 trình duyệt khác nhau hoặc trình duyệt ẩn danh để test tương tác ẩn/hiện menu giữa tài khoản Admin và Kế toán).*

---

## 🛠 Khắc phục các lỗi phổ biến (Troubleshooting)

1. **Lỗi "Cannot read properties of undefined (reading 'xxx')" khi gọi API:**
   - Đảm bảo bạn đã chạy `npx prisma generate` sau mỗi lần `git pull` mã nguồn mới về có chứa thay đổi trong `schema.prisma`.
2. **Lỗi Đăng nhập báo lỗi hoặc văng ra ngoài:**
   - Kiểm tra xem file `.env` của bạn có biến `AUTH_SECRET` chưa. NextAuth yêu cầu bắt buộc phải có biến này ở môi trường dev.
3. **Lỗi "[auth][error] MissingSecret":**
   - Lỗi này xuất hiện nếu bạn mất file `.env` hoặc vô tình comment mất dòng chứa `AUTH_SECRET`. Hãy khôi phục lại nó theo định dạng chuẩn (không để dính liền dòng).
4. **Lỗi Mojibake (chữ tiếng Việt hiển thị thành ký tự lạ như Thm):**
   - Đảm bảo IDE (như VSCode) của bạn luôn lưu file ở định dạng UTF-8. Tránh mở file bằng Notepad mặc định cũ trên một số bản Windows cũ.

---

## 🚀 Log Cập Nhật (Changelog) - Tối ưu và Fix Bug Gần Đây

- **Sửa lỗi giao diện Dropdown:** Gỡ bỏ thuộc tính `overflow-hidden` và tối ưu `z-index` trên `DataTable`, giúp menu Sửa/Xóa 3 chấm trên bảng Lô Hàng, Rơ Moóc, Điều Xe có thể click và không bị cắt xén.
- **Tối ưu hiển thị Khách Hàng:** Điều chỉnh cột Khách Hàng ở trang Điều Xe và Lô Hàng hiển thị chính xác trường tên viết tắt ngắn gọn (`tenKhachHang`) đúng như định dạng file Excel yêu cầu ban đầu.
- **Nâng cấp kết nối Database & Tốc độ Ping:** Tích hợp thành công cấu hình Serverless Postgres (`@neondatabase/serverless` & `@prisma/adapter-neon`) và Connection Pooling (`pgbouncer`). Khắc phục triệt để lỗi API phản hồi chậm (giảm từ 5s xuống dưới 1s cho mỗi request).
- **Đồng bộ Version Package:** Xử lý triệt để lỗi crash `Cannot read properties of undefined (reading 'bind')` bằng cách đồng bộ phiên bản tương thích chặt chẽ của `@prisma/client` và `@prisma/adapter-neon`.
- **Phục hồi Mojibake (Lỗi Font Unicode):** Sửa lỗi hiển thị các ký tự lạ trên `KhachHangFormModal`, `RoMoocTable`, `LoHangTable` và `dieu-xe/page.tsx` về lại định dạng tiếng Việt chuẩn UTF-8. File README.md cũng đã được phục hồi font chữ và cấu trúc đầy đủ.

