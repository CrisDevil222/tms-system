# CHANGELOG — Lịch sử Phát triển Hệ thống TMS

Tài liệu này ghi lại toàn bộ các thay đổi, tính năng mới, cải tiến giao diện và bản sửa lỗi từ khi khởi tạo dự án (**16/09/2026**) đến hiện tại (**31/12/2026**).

---

## [31/12/2026] — Làm mới danh mục Cảng/Depot chuẩn hóa từ Excel
- **Giới hạn quyền truy cập danh mục Tổng quan chỉ cho Admin, Nguyễn Quang Hùng và Phạm Thị Liên (`src/lib/checkPermission.ts`, `src/app/(main)/page.tsx`, `src/app/(main)/components/OverviewDashboard.tsx`, `src/app/api/dashboard/summary/route.ts`, `src/app/api/auth/my-permissions/route.ts`, `src/app/api/auth/profile/route.ts`, `src/hooks/usePermissions.tsx`, `src/components/ui/Sidebar.tsx`, `src/components/ui/PageHeader.tsx`, `src/app/(main)/lo-hang/page.tsx`, `src/app/(main)/dieu-xe/page.tsx`, `src/components/cau-hinh/TabProfile.tsx`)**:
  - Chỉ các tài khoản mang quyền `Admin`, `Nguyễn Quang Hùng` hoặc `Phạm Thị Liên` (hỗ trợ cấu hình bổ sung qua biến môi trường `OVERVIEW_ALLOWED_EMAILS`, chuẩn hóa Unicode tiếng Việt `NFC`) mới được phép thấy và truy cập trang **Tổng quan** (`/`).
  - Tự động ẩn mục **Tổng quan** trên thanh menu (`Sidebar`) và liên kết breadcrumb (`PageHeader`, `lo-hang`, `dieu-xe`) đối với tài khoản không có quyền; chuyển hướng phía server từ `/` sang chức năng đầu tiên tài khoản được phép xem (mặc định `/cau-hinh` nếu chưa có quyền khác) và chặn `403` trên API `/api/dashboard/summary`.
  - Siết chặt API `/api/auth/profile` (kiểm tra phiên hoạt động, không trả các trường mật khẩu và chặn người dùng tự đổi họ tên trùng với tài khoản quản trị được bảo vệ).
- **Xóa toàn bộ dữ liệu danh sách Nhà thầu (DB Neon `NhaThau`)**:
  - Xóa sạch toàn bộ **`246`** bản ghi trong bảng `NhaThau` trên Neon PostgreSQL (bảng độc lập, không có khóa ngoại ràng buộc) và đặt lại bộ đếm ID (`NhaThau_id_seq`) về `1`.
  - Xác nhận `prisma/seed-data.json` không chứa khóa `nhaThau` và không có dữ liệu nhà thầu gắn cứng trong mã nguồn; giữ nguyên toàn bộ các bảng và lô hàng hiện có.
- **Xóa toàn bộ dữ liệu trong mục Khách hàng (`prisma/seed-data.json`, DB Neon `KhachHang`)**:
  - Xóa sạch toàn bộ **`398`** bản ghi trong bảng `KhachHang` trên Neon PostgreSQL (xác nhận `0` bản ghi `CongNo` đang tham chiếu khóa ngoại) và đặt lại bộ đếm ID (`KhachHang_id_seq`) về `1`.
  - Làm rỗng mảng `khachHang` (**`395 → 0`** bản ghi) trong `prisma/seed-data.json`; giữ nguyên toàn bộ các bảng/danh mục khác và dữ liệu `LoHang` hiện có.
- **Xóa toàn bộ dữ liệu cũ và nạp lại danh mục Cảng/Depot từ file Excel đã chuẩn hóa (`prisma/seed-data.json`, DB Neon `CangDepot`)**:
  - Xóa `138` bản ghi cũ, đặt lại bộ đếm ID (`CangDepot_id_seq`) về `1`, và nạp **`132` bản ghi duy nhất** từ `134` dòng Excel (loại bỏ 2 dòng trùng lặp `JINGDONG` — `CFS` và `TASA DH` — `CFS`, chuyển giá trị địa chỉ `"-"`/trống về `null`): `Cảng nâng` (`14`), `Cảng hạ` (`13`), `Bãi nâng` (`36`), `Bãi hạ` (`33`), `CFS` (`36`).
  - Bảo toàn liên kết cho toàn bộ `5` lô hàng (`LoHang`) đang tham chiếu tới `CangDepot` bằng cách ánh xạ lại `cangNangId`/`cangHaId` sang ID mới ngay trong cùng transaction.
  - Đồng bộ lại khóa `cangDepot` trong `prisma/seed-data.json` khớp với dữ liệu Neon DB (giữ nguyên toàn bộ các bảng khác).

## [30/12/2026] — Quyền hạn đặc biệt giới hạn ngày xem Lô hàng (`D-10 → D+7`), Xuất Excel tài khoản, Chuẩn hóa `@hunglien.com.vn` & Phân quyền theo tài khoản
- **Đối chiếu, bổ sung dữ liệu Cảng/Depot/CFS từ `danh_sách_cảng_nâng_hạ_1.xlsx` & dùng chung danh sách cho 2 menu Cảng nâng / Cảng hạ-CFS (`prisma/seed-data.json`, DB Neon `CangDepot`, `src/app/(main)/lo-hang/components/LoHangFormModal.tsx`)**:
  - Đối chiếu file Excel với dữ liệu hiện tại (`116` bản ghi) và **bổ sung 22 bản ghi chưa tồn tại** (không xóa dữ liệu cũ), nâng tổng số lên **`138`** bản ghi: `Cảng nâng` (`13`, thêm `TIL - HTIT`), `Cảng hạ` (`13`, thêm `TIL - HTIT`), `Bãi nâng` (`37`), `Bãi hạ` (`34`), `CFS` (`41`, thêm `20` mục gồm `JINGDONG`, `SLP`, `CFS TÂN CẢNG LẠCH HUYỆN`, `VIETFRACHT`, `CFS LIÊN VIỆT`, `TASA DUYÊN HẢI`, `CFS VIỆT THÁI`, `CFS TC128`, `CFS MIPEC`, `SITC ĐÌNH VŨ`, `GLC`, `PAN HẢI AN`, `CFS GEMADEPT`, `NAM PHÁT`, `PEGATRON`, `HONOR`, `ALSC`, `NCTS`, `DHL`, `UPS`).
  - Gộp hai menu chọn **Cảng nâng** và **Cảng hạ / CFS** trong **Thêm/Sửa Lô hàng** dùng chung 1 danh sách đã loại trùng tên (**`86`** tên duy nhất, sắp xếp theo bảng chữ cái tiếng Việt) thay vì tách riêng theo loại như trước; khi lưu vẫn ưu tiên ánh xạ ID đúng nhóm (`Cảng nâng/Bãi nâng` hoặc `Cảng hạ/Bãi hạ/CFS`) nếu trùng tên.
- **Đồng bộ menu bảng chọn Hãng tàu trong Thêm/Sửa Lô hàng (`src/app/(main)/lo-hang/components/LoHangFormModal.tsx`)**:
  - Chuyển trường **Hãng tàu** (`daiLy`) từ ô `<input>` + `<datalist>` mặc định của trình duyệt sang `SearchableSelect`, đồng bộ giao diện và thao tác với **Khách hàng**, **Cảng nâng** và **Cảng hạ / CFS** (tìm theo từ khóa có dấu/không dấu, nhấn `Enter` chọn nhanh, nút xóa chọn `X`, tùy chọn `-- Không chọn --`).
  - Loại trùng danh sách hãng tàu và giữ nguyên giá trị cũ nếu lô hàng đang sửa có tên hãng tàu nằm ngoài danh mục.
- **Cho phép Admin đánh dấu cảnh báo đăng nhập lạ: Bất hợp pháp (chặn IP 30 phút) hoặc Đăng nhập nhầm (cho phép bình thường) (`prisma/schema.prisma`, `src/lib/ipBlock.ts`, `src/auth.ts`, `src/app/(auth)/login/page.tsx`, `src/app/api/access-logs/review/route.ts`, `src/app/api/access-logs/route.ts`, `src/app/(main)/giam-sat-truy-cap/page.tsx`)**:
  - Mở rộng bảng `AccessLog` với các trường đánh giá cảnh báo (`reviewStatus`, `reviewedBy`, `reviewedAt`, `reviewNote`) và thêm bảng `BlockedIp` để quản lý lệnh tạm khóa IP trong **30 phút** (có thể gỡ chặn sớm bất kỳ lúc nào).
  - Thêm API chỉ dành cho Admin (`POST /api/access-logs/review`) hỗ trợ 3 thao tác: **Đánh dấu bất hợp pháp & chặn IP 30 phút** (`illegal_block`), **Đánh dấu đăng nhập nhầm & cho phép truy cập bình thường / tự gỡ chặn** (`accidental_allow`), và **Gỡ chặn IP** (`unblock`).
  - Kiểm tra danh sách IP bị chặn trong `src/auth.ts` trước khi xác thực mật khẩu; nếu IP đang bị khóa sẽ từ chối đăng nhập (`CredentialsSignin` code `ip_blocked`), ghi nhật ký tự động ở trạng thái đã xử lý và hiển thị thông báo rõ ràng trên trang `/login`.
  - Cập nhật giao diện `/giam-sat-truy-cap` (cả bảng máy tính và thẻ di động): hiển thị thẻ **IP đang bị tạm khóa (30 phút)** kèm nút **Gỡ chặn**, thêm bộ lọc **`Chờ xử lý`**, cập nhật banner/KPI theo số cảnh báo chưa xử lý (tự chuyển xanh/ổn định khi Admin xác nhận đăng nhập nhầm), và gắn nút **Chặn IP 30p** / **Đăng nhập nhầm** riêng cho tài khoản Admin.
- **Cho phép Admin xuất Excel hiển thị đầy đủ mật khẩu (lưu bản sao mã hóa AES-256-GCM trong DB) (`prisma/schema.prisma`, `src/lib/passwordCrypto.ts`, `src/lib/exportUsersExcel.ts`, `src/app/api/users/export/route.ts`, `POST /api/users`, `PATCH /api/users/[id]`, `PATCH /api/auth/change-password`, `POST /api/auth/reset-password`, `TabUserManagement.tsx`)**:
  - Thêm cột `matKhauEnc` (nullable) trên bảng `User` lưu bản sao mật khẩu mã hóa **AES-256-GCM** (khóa dẫn xuất từ biến môi trường `PASSWORD_EXPORT_KEY` / `AUTH_SECRET` / `NEXTAUTH_SECRET`, không lưu plaintext và không dùng khóa cứng); xác thực đăng nhập vẫn giữ `bcrypt` (`matKhauHash`).
  - Tự động cập nhật `matKhauEnc` khi tạo tài khoản mới, Admin đặt lại/sửa mật khẩu, người dùng đổi mật khẩu hoặc đặt lại mật khẩu qua link.
  - Chuyển thao tác **Xuất Excel** sang API chỉ dành cho Admin (`POST /api/users/export`) để giải mã trực tiếp phía server và xuất file `.xlsx` đầy đủ mật khẩu (`Cache-Control: no-store`).
  - 19 tài khoản cũ đã lưu bằng `bcrypt` trước đó cần được đặt lại mật khẩu 1 lần để ghi nhận bản sao `matKhauEnc`.
- **Tắt gợi ý nội dung đã nhập trước đây nhưng vẫn giữ sao chép/dán clipboard tại Thêm/Sửa Lô hàng (`src/app/(main)/lo-hang/components/LoHangFormModal.tsx`)**:
  - Thêm `noHistoryProps` (`autoComplete="off"`, `aria-autocomplete="none"`, `data-lpignore="true"`, `data-form-type="other"`) và `autoComplete="off"` trên `<form id="lohang-form">` cho toàn bộ trường nhập tự do ở cả chế độ **Thêm** và **Sửa** (`Số tờ khai`, `Booking / Bill`, `Hãng tàu`, `GW`, `Điểm đóng/trả hàng`, `Ghi chú`, `Số lượng`, `Chi tiết hàng / CONT #`, `SEAL #`).
  - Không chặn `onPaste`/`onDrop`/`onBeforeInput` để người dùng vẫn sao chép/dán từ clipboard bình thường.
- **Mở lại sao chép/dán clipboard trên các trường nhập tự do tại Thêm Lô hàng / Sửa Lô hàng (`src/app/(main)/lo-hang/components/LoHangFormModal.tsx`)**:
  - Gỡ bỏ `noClipboardProps` (các handler chặn `onPaste`, `onDrop`, `onBeforeInput` và `autoComplete="off"`) ở toàn bộ trường nhập tự do của cả 3 bước (`Số tờ khai`, `Booking / Bill`, `Hãng tàu`, `GW`, `Điểm đóng/trả hàng`, `Ghi chú`, `Số lượng`, `Chi tiết hàng / CONT #`, `SEAL #`) và gỡ `autoComplete="off"` trên form `<form id="lohang-form">`.
- **Cập nhật quyền thêm, sửa, xóa lô hàng trong phạm vi ±1 tháng cho tài khoản thường (`src/lib/loHangDateLimit.ts`, `src/app/api/lo-hang/route.ts`, `src/app/api/lo-hang/[id]/route.ts`, `LoHangFormModal.tsx`, `lo-hang/page.tsx`, `SystemClockBadge.tsx`)**:
  - Mở rộng cửa sổ thao tác của tài khoản thường sang **1 tháng trong quá khứ đến 1 tháng trong tương lai** (`createMin → createMax`, tính theo tháng lịch giờ Việt Nam `UTC+7`) cho cả **Thêm (`POST`)**, **Sửa (`PATCH`)** và **Xóa (`DELETE`)** lô hàng (chặn thao tác ngoài phạm vi kèm thông báo rõ ràng; tài khoản có quyền không giới hạn giữ nguyên toàn quyền).
  - Cho phép tài khoản thường xem lại và lọc các lô hàng **do chính mình tạo** (`saleId === currentUserId`) trong toàn bộ phạm vi `±1 tháng` (vẫn giữ nguyên giới hạn `D-10 → D+7` đối với lô hàng chung).
- **Cho phép tài khoản thường thêm lô hàng lên đến 1 tháng trong tương lai (`src/lib/loHangDateLimit.ts`, `src/app/api/lo-hang/route.ts`, `src/app/api/lo-hang/[id]/route.ts`, `LoHangFormModal.tsx`, `lo-hang/page.tsx`, `SystemClockBadge.tsx`)**:
  - Bổ sung mốc `createMax` (**+1 tháng lịch** theo giờ Việt Nam `UTC+7`, xử lý đúng ngày cuối tháng và năm nhuận) trong `getVnLoHangDateWindow`.
  - Kiểm tra chặt chẽ ở cả giao diện và API (`POST /api/lo-hang`): tài khoản thường được phép thêm lô hàng từ ngày hiện tại (`D`) đến tối đa `+1 tháng`; tài khoản có quyền không giới hạn (`Admin`, `Nguyễn Quang Hùng`, `Phạm Thị Liên` hoặc quyền đặc biệt) không bị chặn.
  - Cho phép tài khoản thường xem lại và lọc đúng các lô hàng **do chính mình tạo** (`saleId === currentUserId`) nằm trong khoảng `D+8 → +1 tháng`, trong khi vẫn giữ nguyên giới hạn `D-10 → D+7` cho danh sách lô hàng chung.
- **Cho phép nhập từ khóa tìm gợi ý tại menu chọn Cảng nâng và Cảng hạ/CFS (`src/app/(main)/lo-hang/components/LoHangFormModal.tsx`, `src/components/ui/SearchableSelect.tsx`)**:
  - Chuyển hai ô chọn **Cảng nâng** và **Cảng hạ / CFS** sang `SearchableSelect`, hỗ trợ gõ từ khóa tìm kiếm tiếng Việt không dấu/có dấu (nhấn `Enter` để chọn nhanh kết quả đầu tiên, có nút xóa chọn) và căn chỉnh chiều rộng dropdown an toàn trên di động.
- **Thay thế toàn bộ dữ liệu Cảng/Depot từ file Excel chuẩn (`prisma/seed-data.json`, bảng `CangDepot` trên Neon PostgreSQL)**:
  - Xóa sạch toàn bộ dữ liệu cũ (`327` bản ghi trong `prisma/seed-data.json`, `326` bản ghi trong DB) và nạp lại **116** bản ghi mới từ file `danh_sách_cảng_nâng_hạ.xlsx` (đã loại trùng trong cùng cột: `SAO Á`, `GLC` ở `Bãi nâng` và `Bãi hạ`): `Cảng nâng` (12), `Cảng hạ` (12), `Bãi nâng` (37), `Bãi hạ` (34), `CFS` (21).
  - Ánh xạ lại lô hàng hiện có (`HL_261230001`) sang bản ghi mới (`ĐÌNH VŨ` — `Cảng nâng`, `NAM HẢI ICD` — `Bãi hạ`).
  - Xác nhận phân luồng menu tại **Thêm Lô Hàng** (`LoHangFormModal.tsx`): menu **Cảng nâng** gồm `49` mục (`Cảng nâng` + `Bãi nâng`), menu **Cảng hạ / CFS** gồm `67` mục (`Cảng hạ` + `Bãi hạ` + `CFS`).
- **Nâng cấp Giám sát truy cập & IP (theo dõi cả người ngoài + dễ hiểu + chuẩn di động) & gỡ nút đổi chế độ hiển thị trên Sidebar (`src/app/layout.tsx`, `src/app/(main)/layout.tsx`, `src/auth.ts`, `src/app/api/access-logs/route.ts`, `src/app/(main)/giam-sat-truy-cap/page.tsx`, `src/components/ui/Sidebar.tsx`)**:
  - Chuyển `AccessTracker` lên root layout (`src/app/layout.tsx`) để tự động ghi nhận cả lượt truy cập của **người ngoài chưa đăng nhập** (mở `/login`, `/quen-mat-khau`, `/reset-mat-khau`).
  - Ghi nhận nền sự kiện **`login_failed`** (không lưu mật khẩu) khi có người nhập sai email/mật khẩu hoặc tài khoản bị khóa trong `src/auth.ts`.
  - Bổ sung thanh **Tóm tắt tình hình** bằng tiếng Việt dễ hiểu (Xanh / Vàng / Đỏ), mục **Cách đọc** giải thích thuật ngữ cho người không chuyên, dịch tên đường dẫn sang tiếng Việt thân thiện, và **5 thẻ KPI** bấm lọc nhanh (`Tổng truy cập`, `IP khác nhau`, `Người ngoài`, `Đăng nhập OK`, `Đăng nhập sai`).
  - Tối ưu **Mobile-first** cho `/giam-sat-truy-cap` (sẵn sàng khi đóng gói app Android / Google Play): hiển thị dạng thẻ gọn gàng trên điện thoại thay cho bảng cuộn ngang, thanh lọc cuộn mượt dễ chạm.
  - Gỡ bỏ widget chuyển đổi chế độ hiển thị (`Tự động / Di động / Máy tính`) trên `Sidebar.tsx` theo yêu cầu.
  - Tự động bỏ qua bot/trình duyệt chụp ảnh tự động (`HeadlessChrome`, `vercel-screenshot`, crawler...) ở `/api/access-logs/track`, loại khỏi KPI/biểu đồ và gắn nhãn riêng **`Bot / Tự động`** cho các bản ghi lịch sử để số liệu **Người ngoài** không bị nhiễu.
  - Đổi tiêu đề trang `/giam-sat-truy-cap` thành **`Giám sát truy cập`** (ngắn gọn, đồng bộ với thanh menu bên trái).
- **Tự động mở khóa cột cố định trên điện thoại / màn hình nhỏ (`LoHangTable.tsx`, `DataTable.tsx`)**:
  - Chuyển 10 cột khóa cứng (`STT` → `Chi tiết hàng/CON'T #`) ở bảng Lô hàng & Điều xe sang `lg:sticky` kèm `max-lg:static / max-lg:!left-auto` (chỉ khóa trên máy tính `>= 1024px`). Trên điện thoại (dọc & ngang) toàn bộ cột trượt ngang mượt để xem đủ thông tin từ đầu đến cuối.
  - Chuyển `stickyFirstColumns` và cột `Thao tác` của `DataTable.tsx` sang `md:sticky` (chỉ khóa trên màn `>= 768px`).
  - Giữ nguyên `thead` cố định phía trên (`sticky top-0`) khi cuộn dọc và giữ nguyên 100% hành vi khóa cột trên máy tính.
- **Thiết kế lại giao diện Danh mục Khách hàng (`src/app/(main)/khach-hang/page.tsx`)**:
  - Thay `DataTable` tràn ngang bằng bảng **`table-fixed w-full`** phân bổ tỷ lệ chuẩn 7 cột (`16% | 11% | 19% | 19% | 11% | 17% | 7%`), xuống dòng gọn tối đa 2 dòng (`line-clamp-2`) kèm tooltip xem toàn bộ khi rê chuột → **hiển thị đầy đủ mọi cột trên màn hình máy tính mà không cần kéo thanh trượt ngang**.
  - Bổ sung giao diện **dạng thẻ dọc trên điện thoại** (`< 768px`), huy hiệu đếm tổng số khách hàng và hỗ trợ nhấp đúp dòng để sửa nhanh.
- **Dọn dẹp code, file rác & tối ưu bundle (`package.json`, `Sidebar.tsx`, `pdf-service.ts`, `public/`, `scripts/`)**:
  - Xóa 5 file SVG mẫu mặc định không dùng trong `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).
  - Xóa 3 script migration 1 lần đã thực thi xong (`cleanup-non-admin-users.ts`, `update-admin-email.ts`, `migrate-email-domain.ts`) và gỡ lệnh tương ứng trong `package.json`.
  - Dọn import/biến thừa sau khi gỡ widget đổi chế độ hiển thị trong `Sidebar.tsx` (`Smartphone`, `Monitor`, `ViewModePreference`, `viewportWidth`, `viewportHeight`, `viewMode`, `setViewMode`, `viewModeOptions`).
  - Chuyển `puppeteer` từ `dependencies` sang `devDependencies` và đổi sang dynamic import trong `pdf-service.ts` (trên Vercel chỉ dùng `puppeteer-core` + `@sparticuz/chromium`) để giảm dung lượng bundle deploy trên Vercel.
- **Vá bảo mật nghiêm trọng & sửa bug API theo kết quả kiểm thử (`forgot-password`, `nha-thau`, `render-document`, `lo-hang`, 9 API `[id]`)**:
  - **Bảo mật `/api/auth/forgot-password`**: Ngừng trả `token` đặt lại mật khẩu trực tiếp trong HTTP response để chặn chiếm quyền tài khoản/Admin khi chưa cấu hình SMTP.
  - **Bảo mật `/api/nha-thau`, `/api/nha-thau/[id]` & `/api/render-document`**: Bổ sung kiểm tra đăng nhập `auth()` (trả `401` nếu chưa đăng nhập) và lưu đúng tên người xuất thay vì gán cứng `"Admin"`.
  - **Sửa lỗi 500 lọc tên lái xe tại Điều xe (`/api/lo-hang`)**: Gỡ bỏ trường `laiXeNameNgoai` không tồn tại trong schema `LoHang`.
  - **Sửa lỗi Next.js 16 async `params` tại 9 API `[id]`**: Chuyển sang `params: Promise<{ id: string }>` và `await params` cho `dau-cap-xe`, `dinh-muc-dau`, `gia-cuoc-vo-cont`, `gia-dau`, `hang-hoa`, `thay-sua-chua`, `ty-gia-tien-te`, `vat-tu-phu-tung`, `xuat-kho` (cả `PATCH` & `DELETE`).
- **Cho phép tài khoản Admin đăng nhập tối đa 3 thiết bị cùng lúc (`src/lib/sessionTokens.ts`, `src/auth.ts`, `src/lib/checkPermission.ts`, `src/lib/accessMonitor.ts`, `src/app/api/auth/check-session/route.ts`)**:
  - Hỗ trợ lưu danh sách phiên hoạt động (tối đa **3 phiên đồng thời** theo cơ chế FIFO cho tài khoản Admin; đăng nhập thiết bị thứ 4 sẽ tự đăng xuất phiên cũ nhất), các tài khoản còn lại giữ nguyên giới hạn **1 thiết bị**.
  - Tương thích ngược hoàn toàn với dữ liệu `activeSessionToken` cũ (không cần thay đổi schema DB) và tự động giải phóng đúng slot của thiết bị khi đăng xuất (`events.signOut`).
- **Đổi tên hiển thị hệ thống sang `PMQL Hùng Liên` (`src/components/ui/Sidebar.tsx`, `src/components/ui/MainShell.tsx`, `src/app/layout.tsx`)**:
  - Thay `TMS System` bằng `PMQL Hùng Liên` trên thanh điều hướng bên trái (điều chỉnh `text-lg tracking-wide` để hiển thị gọn trên 1 dòng), tiêu đề mặc định trên mobile và tiêu đề tab trình duyệt (`metadata.title`).
- **Nhận diện trình duyệt di động & tối ưu theo chuẩn Samsung Galaxy S10+ (`src/hooks/useDevice.tsx`, `src/components/ui/MainShell.tsx`, `Sidebar.tsx`, `layout.tsx`, `globals.css`, `PageHeader.tsx`, `FormModal.tsx`, `DataTable.tsx`, `page.tsx`, `lo-hang/page.tsx`, `dieu-xe/page.tsx`)**:
  - Thêm `DeviceProvider` / `useDevice` nhận diện tự động thiết bị di động (dọc & ngang, UA Android/iOS/SamsungBrowser/`SM-G975`, cảm ứng, chuẩn tham chiếu **Samsung Galaxy S10+ `412×869` / `869×412`**) và đồng bộ thuộc tính `data-device`, `data-mobile`, `data-orientation`, `data-touch`, `data-s10-profile` lên `<html>`.
  - Bổ sung `viewport` (`viewportFit: "cover"`, `themeColor: "#0f172a"`), safe-area CSS (`pt-safe`, `pb-safe`, `px-safe`) tránh cụm camera đục lỗ trên S10+ và tối ưu thao tác cảm ứng (`touch-action: manipulation`, `100dvh`).
  - Tự động chuyển thanh điều hướng bên trái sang **thanh trên gọn (Mobile Top Bar) + menu ngăn kéo (Drawer)** trên di động để dành trọn chiều ngang cho nội dung, tăng kích thước vùng chạm (`40–44px`), kèm bộ chuyển đổi nhanh chế độ `Tự động / Di động / Máy tính`.
  - Tối ưu hiển thị cho màn hình hẹp trên `Tổng quan` (lưới thẻ thống kê 2 cột gọn gàng), `PageHeader`, `FormModal` (mở dạng sheet toàn chiều ngang/chiều cao trên di động), `DataTable` (ẩn thanh cuộn ngang dày phía trên, ưu tiên vuốt cảm ứng) và tiêu đề trang `Lô hàng` / `Điều xe`.
- **Bổ sung khả năng thu gọn thanh điều hướng bên trái (`src/components/ui/Sidebar.tsx`)**:
  - Thêm nút thu gọn/mở rộng (`PanelLeftClose` / `PanelLeftOpen`) chuyển đổi chiều rộng sidebar giữa `256px` (`w-64`) và `64px` (`w-16`), giải phóng thêm `192px` chiều ngang cho vùng thao tác chính và tự động lưu trạng thái vào `localStorage` (`sidebar-collapsed`).
  - Khi thu gọn, hiển thị biểu tượng gọn gàng kèm menu nổi (flyout) khi rê chuột hoặc bấm vào nhóm mục lớn để truy cập nhanh các mục con mà không cần mở rộng lại sidebar, cùng nút tìm kiếm mở rộng nhanh.
- **Thiết kế lại phông chữ & phân cấp thanh điều hướng bên trái (`src/components/ui/Sidebar.tsx`)**:
  - Phân tách rõ hai cấp hiển thị: **mục lớn** (`Tổng quan`, `Điều hành`, `Danh mục`, `Nhiên liệu`, `Kế toán`, `Sửa chữa`, `Báo cáo`, `Mẫu đơn phiếu`, `Cấu hình`) dùng chữ in hoa đậm (`13.5px`, `font-bold`, `tracking-wider`, màu sáng nổi bật, icon `18px`); **mục nhỏ** (`Lô hàng`, `Điều xe`, `Khách hàng`, v.v.) dùng chữ thường tự nhiên (`12.5px`, `font-normal`, icon `14px`, màu dịu hơn, thụt lề kèm đường kẻ phân cấp).
  - Làm nổi bật nhóm lớn đang chứa trang hiện hành và thay thế các token màu chưa định nghĩa (`sidebar-muted`, `sidebar-icon`) bằng bảng màu `slate` tương phản rõ nét.
- **Thiết kế lại Nhập Excel Cảng/Depot & phân luồng menu Thêm Lô Hàng (`src/lib/catalogImportConfig.ts`, `src/components/ui/CatalogExcelImportButton.tsx`, `src/app/api/danh-muc/import/route.ts`, `CangDepotFormModal.tsx`, `LoHangFormModal.tsx`)**:
  - Cập nhật file mẫu và quy tắc **Nhập Excel** tại `Cảng/Depot` với đúng 5 cột theo thứ tự: `1. Cảng nâng`, `2. Cảng hạ`, `3. Bãi nâng`, `4. Bãi hạ`, `5. CFS`; đọc độc lập từng cột (bỏ qua ô trống, chống trùng theo cặp `(tenCang, loai)`) và cập nhật lựa chọn `Loại` trong form thêm/sửa `Cảng/Depot`.
  - Phân lọc tự động danh sách hiển thị tại màn hình **Thêm Lô Hàng**: các mục thuộc `Cảng nâng`, `Bãi nâng` hiển thị ở menu **Cảng nâng**; các mục thuộc `Cảng hạ`, `Bãi hạ`, `CFS` hiển thị ở menu **Cảng hạ / CFS**.
- **Bổ sung nút Xuất Excel tại mục Cảng/Depot (`src/lib/exportCangDepotExcel.ts`, `src/app/(main)/cang-depot/page.tsx`)**:
  - Thêm nút **Xuất Excel** bên cạnh **Nhập Excel** xuất danh sách `Cảng/Depot` đang hiển thị (theo bộ lọc tìm kiếm và thứ tự sắp xếp trên web) ra file `.xlsx`.
  - Giữ nguyên định dạng giống bảng trên web: 3 cột `TÊN CẢNG`, `LOẠI`, `ĐỊA CHỈ`, tiêu đề nền `slate-50` chữ in hoa `slate-700`, dữ liệu trống hiển thị `-`, định dạng ô dạng văn bản (`@`) để không bị biến đổi các giá trị số/giờ và tự căn chỉnh độ rộng cột/chiều cao dòng.
- **Chặn dán & gợi ý clipboard ở các trường nhập tay khi Thêm lô hàng (`src/app/(main)/lo-hang/components/LoHangFormModal.tsx`)**:
  - Chặn `onPaste`, `onDrop`, `onBeforeInput` (`insertFromPaste` / `insertFromDrop`) và tắt `autoComplete="off"` ở chế độ **Thêm lô hàng mới** trên các ô nhập tay ở cả 3 bước (`Số tờ khai`, `Booking / Bill`, `Hãng tàu`, `GW`, `Điểm đóng/trả hàng`, `Ghi chú`, `Số lượng`, `Chi tiết hàng / CONT #`, `SEAL #`).
- **Cập nhật trang Đăng nhập (`src/app/(auth)/login/page.tsx`)**:
  - Xóa ô tích **Nhớ mật khẩu** và logic lưu `rememberedEmail` ở `localStorage`.
  - Thay nội dung chân trang bằng 3 dòng căn giữa cho thông tin pháp lý công ty: `Công Ty TNHH Vận Tải & Xuất Nhập Khẩu Hùng Liên.` / `Số 13/59 Lê Lợi, Phường Gia Viên, TP Hải Phòng, Việt Nam.` / `Mã số thuế 0201561573`.
- **Bổ sung xuất Excel danh sách tài khoản (`src/lib/exportUsersExcel.ts`, `TabUserManagement.tsx`)**:
  - Thêm nút **Xuất Excel** trong tab **Quản lý tài khoản** xuất file `.xlsx` (`exceljs`) gồm 4 cột: `Email`, `Họ tên`, `Vai trò`, `Mật khẩu`.
  - Không lưu mật khẩu dạng rõ vào database: các tài khoản vừa được tạo mới hoặc đặt lại/đổi mật khẩu trong phiên làm việc hiện tại sẽ hiển thị đúng mật khẩu trên cột `Mật khẩu`, các tài khoản cũ hiển thị `(Đã mã hóa bảo mật)`.
- **Bổ sung quyền hạn đặc biệt giới hạn khoảng ngày xem Lô hàng (`D-10` đến `D+7`)**:
  - **Quyền đặc biệt & Cơ sở dữ liệu (`prisma/seed.ts`, `ChucNang`, `PhanQuyen` trên Neon PostgreSQL)**: Thêm chức năng `lo_hang_khong_gioi_han_ngay` (*"Xem lô hàng không giới hạn ngày (vượt D-10 → D+7)"*, nhóm `Quyền Đặc Biệt`) và kích hoạt sẵn cho vai trò `Quản trị viên (Admin)`, `Nguyễn Quang Hùng`, `Phạm Thị Liên`; các vai trò khác mặc định `false`.
  - **Kiểm tra & Thực thi phía Backend (`src/lib/loHangDateLimit.ts`, `src/lib/checkPermission.ts`, `/api/lo-hang`, `/api/lo-hang/[id]`)**:
    - Tài khoản thuộc vai trò `Admin` (`laHeThong = true`), `Nguyễn Quang Hùng`, `Phạm Thị Liên` hoặc được cấp quyền `lo_hang_khong_gioi_han_ngay` được xem lô hàng không giới hạn ngày tháng.
    - Toàn bộ các tài khoản còn lại chỉ được phép xem lô hàng có ngày kế hoạch (`ngayKeoVe`) trong phạm vi `D-10` đến `D+7` (bao gồm cả ngày `D` hiện tại trên đồng hồ hệ thống, theo giờ VN `UTC+7`), áp dụng cho cả danh sách (`GET /api/lo-hang`) và chi tiết (`GET /api/lo-hang/[id]`).
  - **Giao diện (`SystemClockBadge.tsx`, `lo-hang/page.tsx`, `dieu-xe/page.tsx`)**: Hiển thị đồng hồ hệ thống trực tiếp (`HH:mm:ss • dd/MM/yyyy`), nhãn phạm vi ngày xem được phép (`D-10 → D+7`), đồng thời khóa/giới hạn chọn ngày ngoài phạm vi trên bộ lọc `Từ ngày` / `Đến ngày`.
- **Chuẩn hóa đuôi email mặc định `@hunglien.com.vn` cho toàn hệ thống**:
  - **Helper, Giao diện tạo/sửa tài khoản & API (`src/lib/emailDomain.ts`, `UserFormModal.tsx`, `POST /api/users`, `PATCH /api/users/[id]`)**: Khi tạo mới hoặc sửa tài khoản chỉ cần nhập phần tên phía trước, phần đuôi `@hunglien.com.vn` hiển thị cố định bên ngoài khung nhập; backend tự động chuẩn hóa, kiểm tra trùng lặp và bắt buộc tên miền `@hunglien.com.vn`.
  - **Cập nhật seed, script & trang Auth (`prisma/seed.ts`, `scripts/migrate-email-domain.ts`, `scripts/cleanup-non-admin-users.ts`, `scripts/update-admin-email.ts`, `login/page.tsx`, `quen-mat-khau/page.tsx`)**: Thêm lệnh `npm run migrate:email-domain` (`--dry-run` / `--confirm`) và đồng bộ `seed.ts` + placeholder trang Đăng nhập/Quên mật khẩu về `@hunglien.com.vn`.
  - **Áp dụng cho toàn bộ tài khoản hiện tại trên Neon PostgreSQL**: Chuẩn hóa thành công **2/2 tài khoản** hiện có sang tên miền nội bộ và làm mới `activeSessionToken`.
- **Bổ sung tính năng Phân quyền riêng theo từng tài khoản, tách biệt với phân quyền theo loại tài khoản (`VaiTro`)**:
  - **Cơ sở dữ liệu (`prisma/schema.prisma`, Neon PostgreSQL)**: Thêm bảng `PhanQuyenTaiKhoan` (`@@unique([userId, chucNangId])`, `onDelete: Cascade`) lưu các quyền ghi đè riêng của từng `User`, đã đồng bộ lên Neon qua `prisma db push`.
  - **Logic & API (`checkPermission.ts`, `/api/auth/my-permissions`, `/api/phan-quyen-tai-khoan`, `/api/phan-quyen`, `/api/users`)**:
    - Ưu tiên áp dụng `PhanQuyenTaiKhoan` của từng tài khoản trước khi fallback về quyền mặc định của `VaiTro` (riêng tài khoản hệ thống `laHeThong = true` vẫn giữ toàn quyền và được khóa bảo vệ).
    - Thêm API `/api/phan-quyen-tai-khoan` (`GET`, `PATCH`, `DELETE`, yêu cầu `isCurrentUserAdmin()`) hỗ trợ đọc quyền hiệu lực kèm nguồn (`Tùy chỉnh` / `Theo vai trò`), cập nhật từng chức năng hoặc khôi phục về mặc định của vai trò; bổ sung kiểm tra admin & `upsert` cho `/api/phan-quyen`; trả về `soQuyenRieng` trong `GET /api/users`.
  - **Giao diện (`cau-hinh/page.tsx`, `TabPhanQuyenTaiKhoan.tsx`, `TabUserManagement.tsx`)**:
    - Trong tab `Phân quyền`, tách rõ 2 chế độ **Theo loại tài khoản (Vai trò)** và **Theo từng tài khoản** kèm cảnh báo thay đổi chưa lưu khi chuyển chế độ.
    - Giao diện phân quyền theo tài khoản hỗ trợ tìm kiếm/lọc tài khoản có quyền riêng, ma trận chi tiết với cột nguồn quyền (`Tùy chỉnh` / `Theo vai trò`), khôi phục từng dòng hoặc toàn bộ về mặc định vai trò, chọn nhanh theo mẫu và sao chép quyền từ tài khoản khác.
    - Trong `Quản lý tài khoản`, hiển thị huy hiệu `+N quyền riêng` và nút thao tác nhanh mở thẳng ma trận phân quyền riêng cho tài khoản đó.
- **Đổi email tài khoản Admin hệ thống sang `admin@vthl.com` (`prisma/seed.ts`, `scripts/update-admin-email.ts`, `package.json`, trang Auth)**:
  - Cập nhật `prisma/seed.ts` dùng email `admin@vthl.com` cho tài khoản quản trị hệ thống (tự động chuyển đổi nếu database đang tồn tại bản ghi `admin@demo.com` cũ), đồng thời xóa thao tác tạo tài khoản nhân viên mẫu `ketoan@demo.com`, giữ nguyên danh mục `VaiTro` và `PhanQuyen`.
  - Thêm script `scripts/update-admin-email.ts` (`npm run update:admin-email`) hỗ trợ `--dry-run` / `--confirm` để đổi email của tài khoản Admin gốc trên database Neon PostgreSQL sang `admin@vthl.com` và làm mới phiên đăng nhập (`activeSessionToken = null`).
  - Cập nhật placeholder email trên trang Đăng nhập (`src/app/(auth)/login/page.tsx`) và Quên mật khẩu (`src/app/(auth)/quen-mat-khau/page.tsx`) sang `admin@vthl.com`.
- **Bổ sung script dọn dẹp tài khoản (`scripts/cleanup-non-admin-users.ts`, `package.json`)**:
  - Thêm lệnh `npm run cleanup:users` hỗ trợ chế độ xem trước mặc định (`--dry-run`) và thực thi xóa khi truyền cờ `--confirm`.
  - Xác định duy nhất 1 tài khoản Admin gốc hệ thống (`vaiTroRef.laHeThong = true` / `admin@vthl.com`) để giữ lại, tự động hủy nếu không tìm thấy Admin gốc để tránh mất quyền truy cập, và xóa toàn bộ các tài khoản `User` còn lại (bao gồm cả tài khoản admin phụ nếu có) khi chạy với `DATABASE_URL` của Neon PostgreSQL.
- **Thực thi trực tiếp trên database Neon PostgreSQL (`User`)**:
  - Đổi email tài khoản Admin gốc (`ID=1`) từ `admin@demo.com` sang `admin@vthl.com`.
  - Xóa sạch **15 tài khoản** đã thêm vào hệ thống (`ketoan@demo.com`, `ketoan2..5@demo.com`, `cskh1..5@demo.com`, `dieuhanh1..3@demo.com`, `quanly1..2@demo.com`); kiểm chứng lại chỉ còn duy nhất 1 tài khoản Admin gốc `admin@vthl.com`.
- **Dashboard Giám sát truy cập & IP (`non-priority`) (`prisma/schema.prisma`, `src/lib/accessMonitor*.ts`, `src/components/providers/AccessTracker.tsx`, `src/app/api/access-logs/*`, `src/app/(main)/giam-sat-truy-cap/page.tsx`, `src/auth.ts`, `Sidebar.tsx`)**:
  - Thêm bảng `AccessLog` (an toàn, chỉ bổ sung bảng & index mới — không ảnh hưởng bảng dữ liệu hiện có).
  - Ghi nhận nền không chặn (`requestIdleCallback` + `keepalive: true`, chống trùng lặp 5 giây/trang) cho cả lượt truy cập trang (`page_view`) và đăng nhập thành công (`login`) kèm địa chỉ IP thực (`x-forwarded-for` / `x-real-ip`), đường dẫn và thiết bị/trình duyệt.
  - Phân quyền chặt chẽ ở cả UI Sidebar lẫn API (`/api/access-logs` trả `403` cho tài khoản không được phép): chỉ cho phép **Admin** và các tài khoản quản lý được cấu hình qua biến môi trường `ACCESS_MONITOR_EMAILS`.
  - Giao diện `/giam-sat-truy-cap` hiển thị 4 thẻ KPI, biểu đồ lượt truy cập/IP/đăng nhập theo ngày, bảng Top IP, Top tài khoản hoạt động, và nhật ký chi tiết có lọc/tìm kiếm/phân trang.
- **Kiểm chứng**: Pass ESLint (`0` lỗi trên các file thay đổi) và `npm run build` (`84/84` trang).

---

## [29/12/2026] — Thiết kế lại giao diện trang Đăng nhập thương hiệu Hùng Liên
- **Thiết kế lại trang Đăng nhập (`src/app/(auth)/login/page.tsx`)**:
  - Sử dụng ảnh nền ghép chéo 16:9 độ phân giải 4K (`/images/login-bg.webp`, kết hợp cảnh đô thị đêm & cảng container với hiệu ứng chuyển tiếp mờ chéo từ góc trên phải xuống góc dưới trái) ở mức **transparent 60%** (`opacity-40` trên nền trắng).
  - Bổ sung logo **Hung Lien Logistics** tách nền trong suốt (`/images/hung-lien-logo.png`) căn giữa phía trên khung đăng nhập, kèm lớp nền sáng nhẹ giúp chữ thương hiệu sắc nét.
  - Bố cục form đăng nhập kính mờ trung tâm giữ nguyên toàn bộ chức năng xác thực (`Email`, `Mật khẩu`, hiện/ẩn mật khẩu, `Nhớ mật khẩu`, `Quên mật khẩu?`, nút `Đăng nhập` tông đỏ thương hiệu Hùng Liên).
  - Bổ sung chân trang bản quyền căn giữa dưới cùng: `2026. Bản quyền thuộc về DNVT Hùng Liên.`.
- **Sửa lỗi middleware chặn file tĩnh trên trang Đăng nhập (`src/middleware.ts`)**: Loại trừ `/images/` và các file ảnh tĩnh (`.png`, `.jpg`, `.webp`, `.svg`, `.ico`) khỏi auth matcher để ảnh nền và logo hiển thị bình thường trước khi đăng nhập.
- **Xóa sạch dữ liệu Lô hàng & Điều xe, giữ nguyên ngân hàng Danh mục (`LoHang`, `LichSuTrangThai`, `prisma/seed-data.json`)**:
  - Xóa toàn bộ **2.120 bản ghi** `LoHang` (dữ liệu chung cho màn Lô hàng & Điều xe) và **121 bản ghi** `LichSuTrangThai` trên database (đã sao lưu cục bộ trước khi xóa).
  - Làm rỗng mảng `loHang` (`5.550 → 0`) trong `prisma/seed-data.json` để tránh nạp lại dữ liệu mẫu cũ khi chạy seed.
  - Giữ nguyên toàn bộ ngân hàng dữ liệu Danh mục (`KhachHang`, `HangTau`, `DaiLy`, `NhaThau`, `CangDepot`, `Xe`, `TaiXe`, `RoMooc`, `TuyenDuong`).

---

## [25/12/2026] — Định dạng file Xuất Excel giống hệt bảng trên web
- **Nâng cấp xuất Excel có định dạng đầy đủ (`exportLoHangExcel.ts`, `exceljs`)**: Chuyển xuất Excel Lô hàng & Điều xe sang `exceljs` để giữ nguyên định dạng trực quan giống bảng trên web:
  - Dòng tiêu đề in đậm, nền xám nhạt (`#F1F5F9`), viền rõ nét, tự động xuống dòng, bật sẵn `AutoFilter` và cố định dòng tiêu đề + các cột đầu giống web (`Freeze Panes`).
  - Màu nền & chữ badge chuẩn cho từng **Phân loại** (`Nhập FCL`, `Nhập LCL`, `Xuất FCL`, `Xuất LCL`, `Chuyển kho`, `Chỉ định`) và **Trạng thái** (`Chưa gán xe` đỏ, `Đã gán xe` xanh lá).
  - Tô màu vàng dòng **Hàng chỉ định**, tô đỏ ô/dòng trùng **SEAL #**, sọc xen kẽ các dòng thường, căn lề chuẩn, ép định dạng text (`@`) cho `Số tờ khai`, `Bill/Booking`, `SEAL #`, `SĐT` để không mất số 0 đầu.

---

## [22/12/2026] — Dọn dẹp mã nguồn dư thừa toàn hệ thống
- **Vá lỗ hổng bảo mật & Bổ sung xác thực API**:
  - Bổ sung kiểm tra đăng nhập `auth()` (trả về `401` nếu chưa đăng nhập) cho 6 API route nội bộ còn thiếu: `chuc-nang`, `vai-tro`, `dashboard/summary`, `dai-ly`, `dai-ly/[id]`, `mau-don-phieu/[id]`.
  - Chạy `npm audit fix` (an toàn, không `--force`) giảm từ **10 lỗ hổng** xuống còn **2** (vá xong `ws`, `sharp`, `source-map-js`, `semver`, `zod`, `chromium-bidi`, `puppeteer`, `puppeteer-core`). Kiểm chứng `npm run build` pass (`84/84` trang).
- **Xóa trang, component, API route & file cũ không còn sử dụng**:
  - Giao diện: xóa `/demo` (`src/app/(main)/demo`), `/hang-tau` (`src/app/(main)/hang-tau` — giữ nguyên `/api/hang-tau` cho cột `GW`), và `src/components/ui/ClientSidebarWrapper.tsx`.
  - API: xóa `src/app/api/lo-hang/[id]/print-lenh-van-chuyen/route.ts` và `src/app/api/vai-tro/[id]/route.ts`.
  - File cũ: xóa `prisma/seed.js`, `dev.db`, `prisma/dev.db`, `CLAUDE.md`.
- **Dọn code chết & thư viện npm thừa (giữ nguyên `prisma/schema.prisma` và dữ liệu)**:
  - Gỡ 3 package không dùng (`csv-parse`, `html-react-parser`, `tailwind-merge`), giữ nguyên `@tiptap/pm`.
  - Dọn import, prop, state và hàm chết trong `LoHangTable.tsx` (kèm bỏ prop thừa ở `lo-hang/page.tsx`, `dieu-xe/page.tsx`), `LoHangFormModal.tsx` (`cang-depots-list`, `TransportRow.customType` — giữ `hangTaus` & `editCustomLoaiCont`), `/api/lo-hang/route.ts` (`tiers`, nhánh `soLuongCont20/40/45` cũ), `mau-don-phieu/[id]/route.ts`, `catalogImportConfig.ts`, `Sidebar.tsx`, `useMouseDragScroll.ts`, `TemplateEditor.tsx`, `TemplatesTable.tsx` và các form modal liên quan.
  - Kiểm chứng `npm run build` thành công (`84/84` trang) và `0` lỗi TypeScript mới phát sinh.

---

## [21/12/2026] — Mở rộng danh mục Container & Chuẩn hóa Changelog theo ngày
- **Bổ sung các loại container `40OT`, `20OT`, `40FR`, `20FR`, `40RF`, `20RF`, `40Tank`, `20Tank` (`LoHangFormModal`, `GiaCuocVoContFormModal`)**: Thêm đầy đủ 8 loại cont mới vào danh sách chọn loại xe/cont khi thêm mới, sửa lô hàng và giá cước vỏ cont.
- **Phân tách `CHANGELOG.md` theo từng ngày**: Tách các cập nhật ngày `12/12`, `14/12`, `15/12`, `21/12/2026` thành từng mục ngày riêng biệt.

---

## [15/12/2026] — Dọn dữ liệu Xe/Tài xế cũ, Mặc định Xe Nội bộ, Sửa Ghép Xe & Màu trạng thái
- **Bổ sung loại xe `7T` (`LoHangFormModal`, `GiaCuocVoContFormModal`)**: Thêm lựa chọn `7T` (nằm giữa `5T` và `8T`) vào danh sách loại xe/cont khi tạo mới, sửa lô hàng và bảng giá cước vỏ cont.
- **Xóa toàn bộ danh sách Xe hiện tại (`Xe`, `seed-data.json`)**: Xóa toàn bộ 168 bản ghi xe trong cơ sở dữ liệu (đồng thời dọn 2 bản ghi `GhepXeTaiXe` phụ thuộc và gỡ `xeId` trên 52 lô hàng liên quan) và làm rỗng mảng `xe` trong `prisma/seed-data.json`.
- **Xóa danh sách Tài xế cũ & Mặc định toàn bộ Xe là Nội bộ (`XeFormModal`, `/api/xe`, `seed-data.json`)**:
  - Xóa toàn bộ 153 bản ghi tài xế cũ trong CSDL và `prisma/seed-data.json` (gỡ liên kết `taiXeId` ở `GhepXeTaiXe` trước khi xóa).
  - Cập nhật toàn bộ danh sách phương tiện hiện có về `loaiNhaXe = "noi_bo"`, mặc định `noi_bo` khi tạo mới tại `/api/xe` và loại bỏ bảng chọn `Nội bộ / Ngoài` trong `XeFormModal.tsx`.
- **Khắc phục lỗi lưu/sửa Ghép Xe - Tài Xế (`GhepXeFormModal`, `/api/ghep-xe-tai-xe`)**: Chuyển API `/api/ghep-xe-tai-xe` và `[id]` sang dùng chung Neon `prisma` singleton (`@/lib/prisma`) kèm validate ID an toàn, đồng thời nâng cấp `GhepXeFormModal` sang `SearchableSelect` điều khiển qua `Controller` để không bị mất giá trị `xeId`/`romoocId`/`taiXeId` khi tải danh sách bất đồng bộ lúc mở Sửa.
- **Đổi màu trạng thái `Chưa gán xe` sang màu đỏ (`LoHangTable`, `dieu-xe/page.tsx`)**: Cập nhật badge `Chưa gán xe` trên bảng Điều xe sang tông đỏ (`bg-red-50 text-red-700 border-red-200`) và chỉ số `Tổng xe chưa gán` ở thanh đáy sang `text-red-400`.

---

## [14/12/2026] — Nạp dữ liệu Khách hàng/Hãng tàu mới, Nhập/Xuất Excel & Tìm kiếm gợi ý
- **Tìm kiếm gợi ý Nhà xe ngoài trong modal Gán xe (`DieuXeFormModal`)**: Thay `<select>` thuần ở ô `Tên nhà xe ngoài` bằng `SearchableSelect`, cho phép gõ ký tự bất kỳ (theo cả mã lẫn tên công ty nhà thầu, không phân biệt hoa/thường hay dấu) để lọc chọn nhanh.
- **Cải thiện giao diện Danh sách nhà thầu & Đồng bộ Xuất Excel Lô hàng/Điều xe giống hệt màn hình**:
  - Cập nhật `nha-thau/page.tsx` và `NhaThauFormModal.tsx`: đồng bộ nhãn `Tên nhà thầu` (`maNhaThau`) và `Mã nhà thầu *` (`tenNhaThau`), rút gọn thông minh cột dài kèm tooltip đầy đủ, hiển thị tổng số lượng bản ghi.
  - Tạo helper `exportLoHangToExcel` (`src/lib/exportLoHangExcel.ts`) thay thế xuất `.csv` cũ ở `Lô hàng` và `Điều xe` bằng file `.xlsx` thực thụ với đầy đủ các cột, đúng thứ tự và định dạng hiển thị giống hệt trên web (`NGÀY KH`, `PHÂN LOẠI`, `TRẠNG THÁI` ở Điều xe, `BKS`, `SĐT LÁI XE`, `NHÀ XE`, `DEM/DET/CY`, `GHI CHÚ`, `SALE`...).
- **Đổi tên 2 cột `Mã nhà thầu` và `Tên nhà thầu` trên Danh sách nhà thầu (`nha-thau/page.tsx`, `catalogImportConfig.ts`)**: Đổi tiêu đề cột 1 (`maNhaThau`) thành `Tên nhà thầu` và cột 2 (`tenNhaThau`) thành `Mã nhà thầu`, đồng thời cập nhật đồng bộ thứ tự tiêu đề Nhập Excel tương ứng.
- **Sửa lỗi Nhập Excel không nhận tiêu đề viết hoa (`CatalogExcelImportButton`, `/api/danh-muc/import`)**: Chuẩn hóa so sánh tên cột tiêu đề không phân biệt chữ hoa/thường và khoảng trắng thừa (`MÃ NHÀ THẦU` khớp với `Mã nhà thầu`), vẫn giữ nguyên điều kiện bắt buộc đúng tên và đúng thứ tự cột.
- **Nạp 40 mã hãng tàu vào danh mục Hãng tàu (`DaiLy`)**: Nạp đủ 40 mã (`AEL`, `APL`, `ASL`, `CKL`, `CMA`, `CNC`, `COSCO`, `CUL`, `DJS`, `EMC`, `ESL`, `FESCO`, `HẢI`, `HED`, `HLB`, `HMM`, `INTERASIA`, `ISC`, `KMTC`, `MATSON`, `MSC`, `MSK`, `NSL`, `ONE`, `OOCL`, `PANCON`, `PANOCEAN`, `PIL`, `RCL`, `SINOTRAN`, `SITC`, `SJJ`, `SML`, `SNK`, `TSL`, `VIMC`, `WHL`, `YCK`, `YML`, `ZIM`) vào cột `Mã hãng tàu` (`maDaiLy`) và `Tên hãng tàu` (`tenDaiLy`), giữ nguyên giá trị `-` (tổng 41 bản ghi).
- **Loại bỏ giá trị `Nội địa` khỏi Phân loại lô hàng**: Gỡ bỏ `Nội địa` khỏi form Thêm/Sửa (`LoHangFormModal`), bộ lọc & thanh chỉ số đáy (`Lô hàng`, `Điều xe`), badge bảng (`LoHangTable`) và API `/api/lo-hang`.
- **Phân biệt màu `Xuất FCL` / `Xuất LCL` & Bỏ `Nhập AIR` / `Xuất AIR`**:
  - Đổi màu badge và chỉ số `Xuất LCL` sang tông đỏ hồng (`rose`) để tách biệt hoàn toàn với `Xuất FCL` (`emerald` xanh lá) trên `LoHangTable` và thanh đáy `Lô hàng`.
  - Gỡ bỏ `Nhập AIR` và `Xuất AIR` khỏi form Thêm/Sửa (`LoHangFormModal`), bộ lọc (`Lô hàng`, `Điều xe`), bảng (`LoHangTable`) và API `/api/lo-hang`.
- **Sửa lỗi nhập GW trong Thêm mới / Sửa lô hàng không lưu ra bảng (`LoHangFormModal`)**: Bổ sung trường `hangTauInput: z.string().optional()` vào Zod `schema` để `zodResolver` không tự động loại bỏ giá trị GW khi submit form.
- **Tìm kiếm chuỗi ký tự bất kỳ cho toàn bộ Danh mục & Dropdown Khách hàng (`SearchableSelect`, API Danh mục)**:
  - Tạo component `SearchableSelect` hỗ trợ gõ tìm theo chuỗi ký tự bất kỳ (không phân biệt hoa/thường và hỗ trợ tìm không dấu tiếng Việt) thay thế `<select>` thuần ở ô chọn Khách hàng trong `LoHangFormModal` và bộ lọc Khách hàng tại màn `Lô hàng` & `Điều xe`.
  - Bổ sung `mode: "insensitive"` cho truy vấn `contains` ở 6 API Danh mục (`khach-hang`, `ro-mooc`, `tai-xe`, `cang-depot`, `tuyen-duong`, `hang-tau`), đồng thời mở rộng tìm kiếm Khách hàng theo `tenXuatHoaDon` và `maSoThue`.
- **Chuyển trường Số tờ khai sang nhập tự do không dấu cách (`LoHangFormModal`)**: Bỏ giới hạn chỉ nhập số tự nhiên và `inputMode="numeric"` ở ô `Số tờ khai`, cho phép nhập tự do cả chữ/số/ký tự và tự động chặn/loại bỏ mọi dấu cách (`\s+`) tương tự ô `GW`.
- **Xóa danh mục GW & Chuyển trường GW sang nhập tự do không dấu cách (`Sidebar`, `LoHangFormModal`)**: Gỡ mục `GW` khỏi menu Danh mục trên `Sidebar.tsx`, đồng thời chuyển ô `GW` trong modal Thêm/Sửa lô hàng sang nhập tự do thuần túy và tự động chặn/loại bỏ mọi dấu cách (`\s+`).
- **Sửa lỗi lệch cột `Hãng tàu` và `GW` trên bảng (`LoHangTable`)**: Khớp lại hiển thị cột `GW` lấy đúng dữ liệu `hangTau.tenHangTau` và cột `Hãng tàu` lấy đúng dữ liệu `daiLy` đồng bộ với form thêm mới/sửa lô hàng.
- **Nạp dữ liệu khách hàng mới & Bổ sung Nhập Excel cho toàn bộ Danh mục**:
  - Xóa toàn bộ dữ liệu khách hàng cũ trong CSDL và `prisma/seed-data.json` (giữ lại duy nhất `UNNAMED`), đồng thời nạp mới 394 khách hàng từ 3 nhóm `NHÀ MÁY` (95), `FWD` (57), `VT` (242) (tổng 395 bản ghi gồm `UNNAMED`).
  - Thêm nút **Nhập Excel** (`CatalogExcelImportButton` + `/api/danh-muc/import` + `catalogImportConfig.ts`) tại 9 màn hình Danh mục (`Khách hàng`, `Danh sách phương tiện`, `Rơ-mooc`, `Tài xế`, `Cảng/Depot`, `Tuyến đường`, `GW`, `Hãng tàu`, `Danh sách nhà thầu`), kiểm tra nghiêm ngặt tên cột và thứ tự cột phải khớp 100% với bảng trên web kèm nút **Tải file mẫu (.xlsx)**.
- **Đồng bộ hiển thị loại xe `(-)` khi Sửa / Copy lô hàng (`LoHangFormModal`, `lo-hang/page.tsx`)**: Sửa fallback khi `loaiCont` rỗng/`null` từ `"20DC"` sang `"-"` để các lô hàng đang hiển thị `(-)` trên bảng khi mở menu Sửa hoặc Copy không bị tự động đổi thành `20DC`.
- **Sửa lỗi mất hiển thị Phân loại khi chọn loại xe `(-)` (`LoHangTable`, `LoHangFormModal`)**: Bỏ điều kiện ép cột Phân loại thành `-` khi `loaiCont === "-"` trong `LoHangTable.tsx` để bảng Lô hàng và Điều xe luôn hiển thị đúng nhãn Phân loại (`Nhập FCL`, `Xuất FCL`, v.v.), đồng thời sửa lại logic chọn mặc định `"-"` khi mở Sửa lô hàng trong `LoHangFormModal.tsx`.

---

## [12/12/2026] — Hoàn thiện bố cục bảng, Nhập liệu trực tiếp, Chỉ số & Tài liệu triển khai
- **Chuẩn hóa văn phong tài liệu triển khai (`README.md`, `DEPLOY_DOMAIN.md`)**: Lược bỏ các ghi chú nội bộ ("dùng trao đổi / đàm phán với Ban Giám Đốc", "khi đàm phán") để tài liệu mang tính chuyên nghiệp, trang trọng khi bàn giao.
- **Bổ sung giải trình chi tiết về Vercel phục vụ trao đổi/đàm phán với doanh nghiệp (`README.md`, `DEPLOY_DOMAIN.md`)**: Giải thích rõ cơ chế vận hành của Vercel (Edge CDN, Serverless Functions, Zero-downtime & Rollback, SSL tự động), tính độc lập dữ liệu trên Neon PostgreSQL (không bị khóa chặt nhà cung cấp), so sánh gói Hobby vs Pro cho doanh nghiệp, và so sánh vận hành với VPS truyền thống.
- **Rà soát & làm rõ tài liệu triển khai (`README.md`, `DEPLOY_DOMAIN.md`)**: Bổ sung phần tóm tắt dễ hiểu cho người vận hành, hướng dẫn khởi tạo project trên Vercel, lệnh tạo `AUTH_SECRET`, cảnh báo tách riêng `DATABASE_URL` Dev/Production, thời điểm thêm `AUTH_URL=https://hunglien.com.vn` để tránh lỗi redirect khi test trên `*.vercel.app`, và lưu ý xóa bản ghi DNS cũ khi trỏ `hunglien.com.vn`.
- **Hiển thị giải trình kiến trúc & tích hợp tên miền `hunglien.com.vn` trực tiếp trên `README.md`**: Bổ sung mục nguyên lý hoạt động, sơ đồ tích hợp GitHub – Vercel – Neon PostgreSQL và lộ trình gắn tên miền `hunglien.com.vn` ngay trên `README.md` kèm liên kết nhanh tới `DEPLOY_DOMAIN.md`.
- **Tài liệu giải trình kiến trúc & tích hợp tên miền `hunglien.com.vn` (`DEPLOY_DOMAIN.md`)**: Bổ sung tài liệu giải trình nguyên lý hoạt động web, luồng tích hợp GitHub – Vercel – Neon PostgreSQL và checklist cấu hình DNS/SSL/Environment Variables cho tên miền `hunglien.com.vn`; đồng thời rà soát mã nguồn xác nhận không có URL hardcode và đã bật `trustHost: true` cho NextAuth.
- **Sửa lỗi hiển thị ID số ở modal Sửa Gán Xe (`DieuXeFormModal` & `Combobox`)**: Bổ sung prop `displayValue` cho component `Combobox` và truyền nhãn hiển thị (`xeLabel`, `laiXeLabel`, `romoocLabel`) từ dữ liệu lô hàng / tự động ghép xe vào 3 ô chọn Xe, Tài xế, Rơ-mooc để khi mở sửa gán xe hiển thị đúng biển số và tên tài xế thay vì ID số.
- **Sắp xếp ngày tăng dần (nhỏ/sớm trước)** (`4aa1e68`): Đổi quy tắc sắp xếp theo `Ngày kế hoạch` thành tăng dần (`a.localeCompare(b)`), ngày nhỏ hơn xếp trên đầu, ngày lớn hơn xếp dần xuống dưới (lô chưa có ngày nằm cuối).
- **Thêm phân loại `Nhập AIR` & `Xuất AIR`** (`700db8d`): Bổ sung 2 lựa chọn `Nhập AIR` và `Xuất AIR` vào cuối dropdown Phân loại/Loại hàng trên form tạo/sửa lô hàng, bộ lọc Lô hàng & Điều xe, API sắp xếp/lọc và badge hiển thị trên bảng.
- **Mở rộng cột `Nhà xe` (+60%) & Nhập tự do `DEM/DET/CY` ngoài bảng** (`1f393ba`):
  - Tăng độ rộng cột `Nhà xe` lên `86px` (`v16`).
  - Thêm trường `demDetCy` vào bảng `LoHang` trên Neon PostgreSQL (`prisma db push`), cho phép sửa trực tiếp ngoài bảng tương tự `SĐT lái xe` (`InlineEditableCell`).
- **Nới rộng cột `Tên lái xe` (+30%)** (`e09d00e`): Tăng độ rộng mặc định cột `Tên lái xe` từ `84px` lên `110px` (`v15`).
- **Liên kết `CHANGELOG.md` ở đầu `README.md`** (`4015004`): Gắn đường dẫn truy cập nhanh tới `CHANGELOG.md` ngay đầu trang README trên GitHub.
- **Thanh chỉ số đáy Lô hàng, Sửa lỗi thêm Tài xế & Kiểm tra 33 bảng DB** (`6f14faa`):
  - Thiết kế lại thanh đáy màn hình **Lô hàng** gồm 11 chỉ số: `Tổng lô hàng`, `Nhập FCL`, `Nhập LCL`, `Xuất FCL`, `Xuất LCL`, `Chuyển Kho`, `Nội địa`, `Chỉ định`, `CON'T 20`, `CON'T 40`, `CON'T 45`.
  - Khắc phục lỗi tạo bản ghi ở **Tài xế** (`TaiXe_id_seq` lệch ở mức `2` vs `152`), đồng thời rà soát và đồng bộ lại toàn bộ serial sequence cho 33 bảng PostgreSQL (sửa thêm `Xe` và `TuyenDuong`).
- **Đổi chỗ cột `Sale` và `Ghi chú`** (`9d3dd63`): Sắp xếp thứ tự cuối bảng thành `DEM/DET/CY` → `Ghi chú` → `Sale`, đồng bộ `<colgroup>` và thao tác kéo thả độ rộng cho cả hai cột.
- **Chuẩn hóa độ rộng cột mặc định (`v14`)** (`4a50282`): Căn chỉnh kích thước cột mặc định hiển thị vừa khít từ `STT` đến hết `SALE` trên lần truy cập đầu tiên.
- **Thanh theo dõi chỉ số ở Điều xe & Cố định resize cột** (`7cfa129`, `59634a7`, `e9cdcea`):
  - Cập nhật thanh dưới cùng màn hình **Điều xe** hiển thị 8 chỉ số: `Tổng số lô`, `CON'T 20`, `CON'T 40`, `CON'T 45`, `Tổng xe đã gán`, `Tổng xe chưa gán`, `Xe VTHL đã gán`, `Xe ngoài đã gán`.
  - Hoán đổi vị trí và nguồn dữ liệu hai cột `GW` và `Hãng tàu`.
  - Đẩy cột `DEM/DET/CY` lên trước cột `Sale`.
  - Sửa triệt để lỗi kéo thả độ rộng cột: đồng bộ `<colgroup>` 1-1 với `<th>`/`<td>`, thêm `data-no-drag="true"` tránh xung đột với `attachMouseDragScroll`, và khóa `width: totalTableWidth` cho `table-fixed`.

---

## [11/12/2026] — Quy tắc nhập liệu, Sắp xếp & Bộ lọc mặc định
- **Cho phép nhập liệu tay `GW` và `Hãng tàu`** (`09fad0a`): Chuyển sang `<input list>` + `<datalist>` gợi ý từ danh mục, tự động tạo/liên kết bản ghi `HangTau` khi nhập tay `GW` mới.
- **Đổi chỗ & bổ sung cột** (`8f370ca`): Thêm cột `DEM/DET/CY`, hiển thị cột `Phân loại` bên trái cột `Trạng thái` trên màn Điều xe, loại bỏ ô nhập ký tự phụ khi chọn loại xe `-` và hiển thị `-` tại cột Phân loại.
- **Bộ lọc ngày mặc định `D` → `D+1`** (`14ac5e4`): Áp dụng cho tất cả màn hình có lọc ngày tại phân hệ **Điều hành** (`/lo-hang`, `/dieu-xe`).
- **Giới hạn `Số tờ khai`** (`6fe3ae6`): Chỉ cho phép nhập chữ số tự nhiên (`0–9`) khi tạo mới lô hàng (kiểm tra cả frontend và backend).
- **Chặn quá khứ, Sắp xếp mới, Đổi tên & Cột `Sale`** (`c341c62`):
  - Không cho phép thêm lô hàng vào ngày trong quá khứ.
  - Đổi quy tắc sắp xếp tổng quan lô hàng: `Ngày kế hoạch` → `Phân loại` (`Nhập FCL → Xuất FCL → Nhập LCL → Xuất LCL → Nội địa → Chuyển kho → Chỉ định`) → `Tên khách hàng` → `Số Bill/Booking`.
  - Đổi tên nhãn danh mục/cột: `Hãng tàu` → `GW`, `Đại lý` → `Hãng tàu`.
  - Thay bộ lọc `SEAL #` bằng `Sale`; hiển thị cột `Sale` theo `User.hoTen` (đã đồng bộ 43 lô hàng cũ).
- **Sắp xếp danh mục A → Z** (`a776351`, `0eb625b`): Sắp xếp theo thứ tự chữ cái tiếng Việt cho Khách hàng, Cảng nâng/hạ, Hãng tàu và Đại lý (giữ `-` ở đầu danh sách).

---

## [10/12/2026] — Phân quyền RBAC, Phiên đăng nhập đơn & Danh mục Khách hàng
- **Tài liệu dự án** (`2444978`): Đại tu `README.md` thành tài liệu chi tiết cho Builder/Developer và Người dùng cơ bản.
- **Quản lý Địa chỉ Khách hàng qua Client** (`2177bba`, `279a226`, `c2aead0`):
  - Nạp địa chỉ giao hàng từ dữ liệu lô hàng vào `KhachHang.diaChiGiaoHangChinh` (151/163 bản ghi), tự động điền vào `Tuyến đường vận chuyển` khi chọn khách hàng (vẫn sửa được).
  - Thu gọn cột địa chỉ trên `/khach-hang` và sửa lỗi `useMemo` làm ẩn cột `Thao tác`.
- **7 danh mục Phân loại & Tô vàng Hàng chỉ định** (`bcfe344`, `4e714e2`, `8d19a55`, `d4345da`): Cập nhật 7 phân loại (`Nhập FCL`, `Nhập LCL`, `Xuất FCL`, `Xuất LCL`, `Nội địa`, `Chuyển kho`, `Chỉ định`) trên form, bảng, bộ lọc; bôi vàng toàn bộ dòng lô hàng được đánh dấu `Hàng chỉ định`.
- **Mở rộng cửa sổ ngày `D-5` đến `D+7`** (`7d801cb`): Nâng giới hạn xem/lọc dữ liệu cho tài khoản thường (trừ Admin).
- **1 Tài khoản — 1 Máy/Trình duyệt** (`e0230de`): Lưu `activeSessionToken` trên `User`, kiểm tra tại API (`checkPermission`) và tự động đăng xuất phiên cũ qua `/api/auth/check-session`.
- **Siết chặt phân quyền RBAC API & UI** (`5ea4751`):
  - Phân tách quyền `lo_hang` và `dieu_xe` trong `/api/lo-hang/[id]`.
  - Bổ sung `checkPermission` cho toàn bộ API danh mục/phương tiện (`xe`, `ro-mooc`, `tai-xe`, `cang-depot`, `tuyen-duong`, `hang-tau`, `ghep-xe-tai-xe`, `print-lenh-van-chuyen`).
  - Ẩn/khóa nút Thêm/Sửa/Copy/Xóa/In/Xuất Excel, double-click và sửa SĐT nhanh theo quyền `can(...)`.
- **Chuẩn hóa biển số xe `XXX-XXX.XX`** (`f511a39`): Đồng bộ định dạng biển số 5 chữ số trên giao diện bảng, popup Điều xe và 168 bản ghi trong bảng `Xe`.

---

## [09/12/2026] — Đại tu 14 hạng mục hệ thống & Chuẩn hóa CON'T # / SEAL #
- **Cập nhật 14 điểm** (`5d33ca1`):
  - Chỉ theo dõi trùng lặp `SEAL #` / `CON'T #` (sau đó tinh chỉnh chỉ báo trùng `SEAL #`).
  - Rà soát chính tả/viết hoa toàn hệ thống; chuẩn hóa nhãn `Chi tiết hàng/CON'T #` và `SEAL #`.
  - Thu gọn bộ lọc Lô hàng 50% và bổ sung lọc `Số tờ khai`, `Booking/Bill`, `Chi tiết hàng/CON'T #`.
  - Bổ sung bộ lọc `Nhà xe`, `BKS`, `Tên lái xe` trên Điều xe.
  - Đổi tên 3 bước tạo lô hàng thành `Thông tin chung 1`, `Thông tin chung 2`, `Thông tin chung 3`; thêm loại xe `40SOC`.
  - Viết HOA toàn bộ tên khách hàng, thêm giá trị dự phòng `UNNAMED` (Khách hàng), `-` (Hãng tàu, Đại lý, Cảng/Depot), `SUB` (Nhà thầu).
  - Thêm trang CRUD `Đại lý` (`/dai-ly`) và `Danh sách nhà thầu` (`/nha-thau`).
  - Nhập biển số xe thuê ngoài theo 3 khung `XXX - XXX . XX` và tự động điền SĐT tài xế dạng `XXXX-XXX-XXX`.

---

## [04/12/2026 – 08/12/2026] — Quy trình tạo Lô hàng 3 bước & Cảnh báo trùng lặp
- **Dashboard & Popup Cảnh báo** (`c361755`, `af1c3f2`): Thêm popup cảnh báo góc trên bên trái khi phát hiện dữ liệu trùng lặp, tô đỏ dòng vi phạm và tích hợp vào mục **Cảnh báo cần xử lý** trên Trang chủ.
- **Wizard 3 bước** (`c6fa67f`, `954bf00`, `a1842bf`): Tách form thêm mới thành 3 bước, chuyển danh sách loại xe bước 2 thành dropdown + nút `+ Thêm mới`, chặn tự động submit khi chuyển từ bước 2 sang bước 3, mở rộng cột tên lái xe.
- **Mã lô nội bộ & UX** (`c83be17`, `77c6f8b`, `7165ad8`, `0555b56`, `6bc09c5`):
  - Quy chuẩn mã lô tự động sinh theo `HL_YYMMDD00X`; hỗ trợ **double-click** vào dòng để mở sửa/gán xe nhanh.
  - Bỏ trường Mô tả hàng hóa, tối ưu vừa màn hình 1080p, sửa lỗi Zod v4 chặn submit.
  - Bổ sung tính năng **Copy** lô hàng kèm khóa bắt buộc đổi Ngày kế hoạch; mặc định nhà xe nội bộ hiển thị `VTHL`.

---

## [30/11/2026] — Tối ưu bảng Excel Lô hàng & Điều xe
- **Đồng nhất giao diện Lô hàng & Điều xe** (`9da6152`, `2030331`, `82e953a`, `bff5c31`, `745cc3b`, `f166d04`, `9d269f2`, `bf9a1f5`, `d33231b`):
  - Khung lưới chuẩn Excel, bỏ cột Thao tác, cố định (freeze) các cột bên trái tới hết Chi tiết hàng.
  - Đổi `Loại cont` → `Loại xe`, `Địa chỉ giao nhận` → `Tuyến đường vận chuyển`, thêm trạng thái `Chưa / Đã gán xe` trên Điều xe.
  - Thiết kế lại giờ giao thành dropdown `00h–23h`, lọc xe đã xóa mềm trong `/api/xe`.

---

## [11/10/2026 – 16/11/2026] — Cuộn ngang Excel, Vercel Deploy & Phân quyền Cấu hình
- **Cấu hình & Phân quyền** (`d001195`): Thiết kế lại giao diện quản lý Vai trò & Phân quyền chi tiết theo chức năng.
- **Cuộn ngang & Thanh công cụ Desktop-like** (`524223d`, `72da84f`, `88fd73d`, `3fd0610`, `3978e70`, `4bbf2a4`):
  - Thêm thanh cuộn ngang phía trên đồng bộ với bảng, hỗ trợ kéo-cuộn bằng chuột (`useMouseDragScroll`).
  - Thanh công cụ hành động 1 hàng, nút Gọn/Thoáng, thanh trạng thái đáy màn hình.
- **Triển khai Vercel & Import dữ liệu thật** (`0452b6d`, `e20758d`, `f95989e`, `e262eb8`, `f756528`, `d9ac8c4`, `7ed3c1a`):
  - Cấu hình Puppeteer/Chromium serverless và `prisma generate` trong `postinstall`/`build` để deploy Vercel.
  - Tối ưu import Excel hàng loạt (1.837+ lô hàng).

---

## [16/09/2026 – 06/10/2026] — Khởi tạo dự án, Chuyển đổi Neon PostgreSQL & Hoàn thiện các phân hệ
- **Chuyển đổi CSDL lên Neon PostgreSQL** (`5087b66`, `c9a2c00`, `d7cb6dc`, `7ccc233`, `9470274`, `8da62e0`, `919834b`, `a3d2418`, `68db60e`):
  - Nâng cấp từ SQLite cục bộ lên PostgreSQL Serverless (`@neondatabase/serverless` & `@prisma/adapter-neon`), xử lý connection pooling `pgbouncer`.
  - Import dữ liệu thật từ spreadsheet VTHL Truck 2025 (1.945 lô hàng).
  - Cấu hình `allowedDevOrigins` và `trustHost: true` hỗ trợ Ngrok / Cloudflare Tunnel.
- **Các phân hệ nghiệp vụ & Danh mục** (`b128341` → `3e9221f`):
  - Khởi tạo nền tảng Next.js App Router + NextAuth v5 + Prisma + RBAC (`a346e91`).
  - Hoàn thiện CRUD và bảng dữ liệu cho: **Lô hàng**, **Điều xe**, **Ghép Xe - Tài xế**, **Quản lý CONT**, **Quản lý quá hạn**, **Khách hàng**, **Xe**, **Rơ-mooc**, **Tài xế**, **Cảng/Depot**, **Tuyến đường**, **Hãng tàu**, **Hàng hóa**, **Giá cước vỏ cont**, **Tỷ giá**.
  - Hoàn thiện phân hệ **Nhiên liệu** (*Định mức dầu*, *Giá dầu*, *Dầu cấp xe*), **Vật tư / Thay sửa chữa / Xuất kho** (`da5811d`), **Kế toán** (*Tạm ứng*, *Công nợ*, *Thu chi lái xe*, *Lương lái xe* — `d3f520b`), **Báo cáo**, **Mẫu đơn phiếu** & **Cấu hình**.
