# TỔNG HỢP CÁP NHẬT TỪ ĐẦU DỰ ÁN ĐẾN NAY (HỆ THỐNG TMS)

Dưới đây là bảng tổng hợp toàn bộ các tính năng, cấu hình và công việc đã hoàn thiện từ khi khởi tạo dự án Hệ thống Quản lý Vận tải (TMS) cho đến thời điểm hiện tại:

## 1. Kiến trúc & Công nghệ (Tech Stack)
- **Framework:** Xây dựng trên nền tảng Next.js (App Router), React, và Tailwind CSS với giao diện hiện đại, tối ưu tốc độ.
- **Xác thực (Authentication):** Tích hợp NextAuth (Auth.js) hỗ trợ đăng nhập bảo mật qua Email/Password và mã hóa mật khẩu (Bcrypt).
- **Cơ sở dữ liệu (Database):**
  - Khởi tạo ban đầu với **SQLite** để phát triển cục bộ.
  - **Đã Nâng cấp lên PostgreSQL (Neon Cloud)** giúp toàn bộ team (nhiều máy tính khác nhau) có thể đọc/ghi dữ liệu chung theo thời gian thực (Real-time sync).
- **ORM:** Sử dụng Prisma ORM để quản lý Schema, Migrations và truy vấn dữ liệu mạnh mẽ.

## 2. Các Module Tính Năng Chính
Hệ thống đã hoàn thiện giao diện (UI) và logic xử lý (CRUD: Thêm, Đọc, Sửa, Xóa) cho các phân hệ:
- **Quản lý Hệ thống & Phân quyền:**
  - Quản lý User (Tài khoản) và Vai trò (Admin, Nhân viên, v.v.).
  - Bảng Phân quyền chi tiết tới từng hành động: Xem, Thêm, Sửa, Xóa, In ấn, Xuất dữ liệu, Toàn quyền cho từng Module.
- **Danh mục Cơ bản:**
  - Quản lý Khách hàng.
  - Quản lý Hãng tàu & Cảng/Depot.
  - Quản lý Hàng hóa & Tuyến đường.
  - Quản lý Đội xe (Xe đầu kéo, Rơ moóc).
  - Quản lý Tài xế.
- **Nghiệp vụ Vận tải:**
  - **Quản lý Lô hàng:** Nắm bắt chi tiết thông tin booking, số container, lịch lấy hàng, trả rỗng.
  - **Điều xe:** (Đang xây dựng/Tối ưu) Ghép nối Tài xế - Xe - Lô hàng.

## 3. Giao diện (UI/UX)
- Giao diện Admin Dashboard chuyên nghiệp với **Sidebar Sidebar có thể thu gọn/mở rộng**.
- Bảng dữ liệu (Data Table) dùng chung có phân trang, tìm kiếm, sắp xếp hiện đại.
- Tái sử dụng các Form Modal (Thêm/Sửa) và Dialog xác nhận xóa an toàn.
- Hệ thống thông báo (Toasts) mượt mà cho mọi thao tác thành công/thất bại.

## 4. Công cụ & Tiện ích (Scripts)
- **Import Dữ liệu từ Excel (\scripts/import-lo-hang.ts\):**
  - Đã xây dựng script tự động đọc file Excel chuyên ngành (VTHL Truck 2025).
  - Tự động bóc tách và tạo mới Khách hàng, Hãng tàu, Cảng/Depot nếu chưa tồn tại.
  - Đã test import thành công ~2000 lô hàng lên Cloud mà không xảy ra lỗi.
- **Export & Sync Dữ liệu (\scripts/export-seed-data.ts\ & \prisma/seed.ts\):**
  - Tính năng trích xuất toàn bộ dữ liệu nghiệp vụ ra file JSON chuẩn hóa.
  - Script Seed được viết lại với thuật toán **Chunked Promise.all** giúp tối ưu hóa cực tốt băng thông khi làm việc với Cloud Database, giảm thời gian nạp hàng ngàn bản ghi từ 30 phút xuống chỉ còn vài giây.

## 5. Khắc phục lỗi & Tối ưu hóa (Bug Fixes & Configs)
- **Cấu hình Domain Ảo (Tunnels):** Cấu hình \llowedDevOrigins\ và \	rustHost: true\ giúp hệ thống (kể cả NextAuth) hoạt động hoàn hảo khi truy cập qua Ngrok hoặc Cloudflare Tunnels (chia sẻ ra internet).
- **Xử lý Redirect Loop:** Khắc phục triệt để lỗi vòng lặp đăng nhập liên tục khi truy cập từ domain khác localhost.
- **Khắc phục lỗi Unicode:** Xử lý triệt để các lỗi liên quan đến file encoding (UTF-8) khi tạo/chỉnh sửa file script bằng Terminal.
