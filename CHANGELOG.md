# CHÚ Ý CẬP NHẬT GẦN NHẤT (Chuyển đổi sang Neon PostgreSQL & Import Dữ Liệu)

Dưới đây là toàn bộ những thay đổi, chỉnh sửa và các tính năng mới đã được cập nhật từ lúc bắt đầu phiên làm việc đến hiện tại:

## 1. Nâng cấp Cơ sở dữ liệu (Database)
- **Chuyển đổi sang PostgreSQL (Neon Cloud):** Xóa bỏ SQLite cục bộ (dev.db), cập nhật prisma/schema.prisma sang provider = "postgresql". Nhờ đó, toàn bộ team có thể làm việc chung trên một cơ sở dữ liệu thời gian thực mà không cần chia sẻ file thủ công.
- **Dọn dẹp Migration cũ:** Xóa bỏ thư mục prisma/migrations cũ của SQLite vì không còn tương thích.

## 2. Công cụ Quản lý Dữ liệu (Scripts)
- **Công cụ Import Excel:** Tạo mới file scripts/import-lo-hang.ts. Hỗ trợ đọc file Excel chứa thông tin Lô hàng, tự động bóc tách và tạo mới Khách hàng, Hãng tàu, Cảng/Depot nếu chưa tồn tại, sau đó import hàng loạt lô hàng vào database.
- **Công cụ Export JSON:** Tạo mới file scripts/export-seed-data.ts giúp trích xuất toàn bộ dữ liệu nghiệp vụ hiện có ra file prisma/seed-data.json chuẩn hóa.
- **Tối ưu hóa Seed Script:** Nâng cấp file prisma/seed.ts để tự động đọc và nạp dữ liệu từ seed-data.json lên database. Đặc biệt, thuật toán import đã được viết lại bằng phương pháp **Chunked Promise.all** giúp tối ưu hóa cực tốt cho Cloud (giảm thời gian import từ 30 phút xuống chỉ còn vài giây).
- **Cập nhật Package.json:** Thêm mới 2 lệnh tắt tiện lợi:
  - npm run import:lo-hang <đường-dẫn-file-excel>
  - npm run export:seed

## 3. Cấu hình Hệ thống & Khắc phục lỗi (Bug Fixes)
- **Sửa lỗi Redirect Loop của NextAuth:** Bổ sung cấu hình trustHost: true vào src/auth.config.ts. Điều này giúp khắc phục triệt để lỗi người dùng không thể đăng nhập khi truy cập ứng dụng qua các domain ảo (như Ngrok hay Cloudflare Tunnels), NextAuth giờ đây đã nhận diện đúng domain đang truy cập.
- **Cấu hình Domain (Ngrok):** Bổ sung thêm cấu hình cho phép hiển thị ảnh và tài nguyên từ các tên miền *.ngrok-free.dev và *.ngrok-free.app vào next.config.ts.
- **Khắc phục lỗi Unicode:** Đảm bảo toàn bộ các file typescript khi tạo/chỉnh sửa đều tuân thủ chuẩn UTF-8.

---
**Hướng dẫn Dành Cho Đồng Nghiệp (khi lấy code về):**
1. Lấy code mới nhất: git pull
2. Cập nhật DATABASE_URL trong file .env theo thông tin chuỗi kết nối của Neon.
3. Chạy lệnh: npx prisma generate
4. Chạy lệnh: npm run dev (Không cần phải chạy lệnh seed vì database là dùng chung trên mây, dữ liệu đã có sẵn).
