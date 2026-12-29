# Hệ thống Quản Lý Vận Tải (TMS System) A

> 📋 **Nhật ký thay đổi (Changelog):** Xem toàn bộ lịch sử cập nhật chi tiết từ khi khởi tạo dự án tại **[CHANGELOG.md](./CHANGELOG.md)**  
> 🌐 **Triển khai & Tên miền `hunglien.com.vn`:** Xem bản giải trình đầy đủ hoặc tài liệu tách riêng tại **[DEPLOY_DOMAIN.md](./DEPLOY_DOMAIN.md)**

**TMS System (Transport Management System)** là nền tảng quản lý điều hành vận tải và logistics toàn diện, hỗ trợ doanh nghiệp quản lý xuyên suốt từ khâu tiếp nhận **Lô hàng**, **Điều xe** (xe nội bộ & thuê ngoài), **Ghép Xe - Tài xế**, **Quản lý CONT**, **Danh mục dùng chung**, **Nhiên liệu**, **Kế toán / Công nợ**, **Báo cáo**, đến **Phân quyền RBAC** chi tiết theo từng vai trò và chức năng.

---

## Mục lục

1. [Kiến trúc & Công nghệ](#-kiến-trúc--công-nghệ)
2. [Nguyên lý hoạt động, Triển khai & Tích hợp tên miền `hunglien.com.vn`](#-nguyên-lý-hoạt-động-triển-khai--tích-hợp-tên-miền-hungliencomvn)
3. [Phần I — Hướng dẫn dành cho Builder / Developer](#-phần-i--hướng-dẫn-dành-cho-builder--developer)
   - [1. Yêu cầu môi trường](#1-yêu-cầu-môi-trường)
   - [2. Cài đặt & Cấu hình](#2-cài-đặt--cấu-hình)
   - [3. Các lệnh phát triển & vận hành](#3-các-lệnh-phát-triển--vận-hành)
   - [4. Cấu trúc thư mục dự án](#4-cấu-trúc-thư-mục-dự-án)
   - [5. Cơ chế Bảo mật, Phân quyền & Phiên đăng nhập](#5-cơ-chế-bảo-mật-phân-quyền--phiên-đăng-nhập)
   - [6. Khắc phục lỗi thường gặp (Troubleshooting)](#-khắc-phục-lỗi-thường-gặp-troubleshooting)
3. [Phần II — Hướng dẫn sử dụng cho Người dùng cơ bản](#-phần-ii--hướng-dẫn-sử-dụng-cho-người-dùng-cơ-bản)
   - [1. Đăng nhập & Quy tắc bảo mật tài khoản](#1-đăng-nhập--quy-tắc-bảo-mật-tài-khoản)
   - [2. Trang Tổng quan (Dashboard)](#2-trang-tổng-quan-dashboard)
   - [3. Phân hệ Điều hành: Lô hàng (`/lo-hang`)](#3-phân-hệ-điều-hành-lô-hàng-lo-hang)
   - [4. Phân hệ Điều hành: Điều xe (`/dieu-xe`)](#4-phân-hệ-điều-hành-điều-xe-dieu-xe)
   - [5. Phân hệ Danh mục (`/khach-hang`, `/xe`, `/nha-thau`, ...)](#5-phân-hệ-danh-mục)
   - [6. Nhiên liệu, Kế toán, Báo cáo & Cấu hình](#6-nhiên-liệu-kế-toán-báo-cáo--cấu-hình)

---

## 🧱 Kiến trúc & Công nghệ

| Thành phần | Công nghệ sử dụng |
| :--- | :--- |
| **Framework** | Next.js `16.3.4` (App Router, Turbopack) + React `19.2.8` |
| **Ngôn ngữ** | TypeScript `5` |
| **Giao diện** | Tailwind CSS `v4`, `lucide-react`, `clsx`, `tailwind-merge` |
| **Cơ sở dữ liệu & ORM** | PostgreSQL (Neon Cloud Serverless) + Prisma ORM `5.22.0` (`@prisma/adapter-neon`) |
| **Xác thực & Phiên** | NextAuth `v5` (`next-auth@5.0.0-beta.32`, JWT Strategy) + `bcryptjs` |
| **Bảng & Biểu đồ** | `@tanstack/react-table` `v8`, `recharts` `v3` |
| **Form & Validate** | `react-hook-form` + `zod` |
| **Tài liệu & In ấn** | `@tiptap/react`, `xlsx`, `csv-parse`, `puppeteer` / `@sparticuz/chromium` |

---

## 🌐 Nguyên lý hoạt động, Triển khai & Tích hợp tên miền `hunglien.com.vn`

### 1. Tóm tắt dễ hiểu (dành cho người vận hành / doanh nghiệp / gắn tên miền)
- **Web chạy ở đâu?** Giao diện và hệ thống xử lý chạy trên nền tảng đám mây **Vercel** (do chính đội ngũ tạo ra Next.js phát triển) — công ty **không cần thuê VPS riêng** hay thuê người trực bảo trì máy chủ/Nginx/SSL.
- **Vercel hoạt động thế nào?**
  - **Phân phối giao diện qua CDN toàn cầu**: Trang web tải nhanh, ổn định cho nhân viên ở nhiều chi nhánh.
  - **Xử lý Serverless theo nhu cầu**: Chỉ kích hoạt tài nguyên khi có người thao tác (tạo lô hàng, điều xe, xuất Excel/PDF), tự mở rộng khi nhiều người dùng cùng lúc, và cho phép **Rollback (quay lại bản cũ)** ngay lập tức nếu bản cập nhật mới gặp sự cố.
  - **Tự động cập nhật & Bảo mật HTTPS**: Đẩy code lên GitHub là Vercel tự build không gián đoạn (zero-downtime), tự cấp và gia hạn chứng chỉ SSL cho `hunglien.com.vn`.
- **Dữ liệu nằm ở đâu & Có bị phụ thuộc Vercel không?** Toàn bộ dữ liệu Lô hàng, Điều xe, Khách hàng, Tài khoản... nằm tách biệt trên **Neon PostgreSQL**, còn mã nguồn thuộc quyền sở hữu trên GitHub. Nếu sau này công ty muốn chuyển sang **VPS riêng, AWS, Google Cloud hoặc server nội bộ**, chỉ cần mang mã nguồn (`npm run build && npm run start`) và giữ nguyên database là chạy được ngay, **không mất dữ liệu và không bị khóa chặt vào nhà cung cấp**.
- **Lưu ý gói Vercel khi vận hành chính thức cho doanh nghiệp**:
  - Gói **Hobby (miễn phí)** chỉ phù hợp giai đoạn chạy thử/demo cá nhân (giới hạn tài nguyên và theo điều khoản của Vercel không dành cho vận hành thương mại).
  - Khi đưa vào sử dụng chính thức cho công ty trên `hunglien.com.vn`, nên dùng gói **Pro** để đảm bảo điều khoản thương mại, hạn mức xử lý cao (đặc biệt cho tác vụ xuất Excel / render PDF trong `vercel.json`) và quản trị quyền sở hữu tài khoản theo Team của công ty. *(Xem tài liệu chi tiết tại [DEPLOY_DOMAIN.md](./DEPLOY_DOMAIN.md)).*

### 2. Kiến trúc kỹ thuật (dành cho Developer)
- **Full-stack Monolith (Next.js App Router)**: Giao diện (`src/app/(main)/*`) và API (`src/app/api/**/route.ts`) nằm chung một mã nguồn, giao tiếp qua `fetch` (REST/JSON).
- **Bảng dữ liệu & Biểu mẫu**: Dùng `@tanstack/react-table` (lưu độ rộng cột vào `localStorage`, lọc/sắp xếp đa tầng, nhập liệu trực tiếp) kết hợp `react-hook-form` + `zod`.
- **Kết nối Database Serverless**: Dùng `Prisma 5.22.0` + `@prisma/adapter-neon` + `@neondatabase/serverless` (`ws` WebSocket) tại `src/lib/prisma.ts`.
- **Xác thực & Phiên (1 tài khoản / 1 thiết bị)**: Dùng **NextAuth v5** (JWT) + `bcryptjs` (`src/auth.ts`, `src/middleware.ts`). Mỗi lần đăng nhập sinh `activeSessionToken` (UUID) mới vào bảng `User`; đăng nhập trên máy khác sẽ tự động đăng xuất máy cũ.
- **Render PDF / Xuất Excel**: Xuất Excel (`xlsx`) và render PDF tại `/api/render-document` bằng `puppeteer-core` + `@sparticuz/chromium` (cấu hình `maxDuration: 30`, `memory: 1024` trong `vercel.json`).

### 3. Luồng triển khai tự động (CI/CD)
```text
[Máy phát triển] ──(git push origin main)──► [GitHub: CrisDevil222/tms-system]
                                                        │ Tự động kích hoạt build
                                                        ▼
[Neon PostgreSQL] ◄──(DATABASE_URL / SSL)── [Vercel Platform: Build & Runtime]
                                                ├─ prisma generate && next build
                                                ├─ Static Assets (CDN)
                                                └─ Serverless Functions (/api/*)
                                                        ▲
                                                        │ HTTPS
                                             [hunglien.com.vn]
```
- **Sẵn sàng trong mã nguồn**: `src/auth.ts` & `src/auth.config.ts` đã bật `trustHost: true` và điều hướng tương đối theo `nextUrl`; không có URL `localhost` hay domain hardcode trong `src/`.

### 4. Lộ trình triển khai & gắn tên miền `hunglien.com.vn` (từng bước)
1. **Đưa mã nguồn lên Vercel (nếu chưa có project)**:
   - Đăng nhập **Vercel** → **Add New → Project** → chọn repo `CrisDevil222/tms-system` (Framework: `Next.js`, giữ nguyên lệnh build mặc định).
   - Ở mục **Environment Variables**, khai báo 2 biến bắt buộc:
     - `DATABASE_URL`: Chuỗi kết nối Neon PostgreSQL **bản Production** *(khuyến cáo tách riêng Database/Branch trên Neon khỏi bản Dev/Local để tránh test nhầm vào dữ liệu thật; nếu là DB mới tinh cần chạy `npx prisma db push` trước khi dùng)*.
     - `AUTH_SECRET`: Chuỗi bí mật ngẫu nhiên (tạo nhanh bằng lệnh `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
   - Nhấn **Deploy** và kiểm tra chạy thử trên link tạm `*.vercel.app` trước *(lúc test link tạm **chưa cần** đặt `AUTH_URL` để tránh bị chuyển hướng sớm sang domain chưa trỏ DNS)*.
2. **Thêm tên miền trên Vercel**:
   - Vào **Project → Settings → Domains**, thêm `hunglien.com.vn` và `www.hunglien.com.vn`.
   - Ghi lại **đúng** giá trị bản ghi `A` / `CNAME` mà màn hình Vercel Domains hiển thị cho project của bạn (ví dụ `A` → `76.76.21.21` hoặc IP/CNAME riêng Vercel cấp).
3. **Trỏ DNS tại nhà cung cấp tên miền `.com.vn`** *(Mắt Bão, Nhân Hòa, Tenten, PA Việt Nam hoặc Cloudflare)*:
   - **Xóa hoặc sửa các bản ghi `A` / `CNAME` cũ** của `@` và `www` (nếu có trỏ về web cũ/trang giữ chỗ) để tránh xung đột SSL.
   - Nhập đúng bản ghi Vercel cung cấp:
     - Tên miền gốc (`@`, hoặc để trống/nhập `hunglien.com.vn` tùy giao diện nhà cung cấp): loại `A` → IP Vercel hiển thị.
     - Tên miền phụ (`www`): loại `CNAME` → giá trị CNAME Vercel hiển thị (thường `cname.vercel-dns.com` hoặc `*.vercel-dns-*.com`).
   - *(Nếu dùng Cloudflare DNS: để **DNS only / mây xám** lúc mới trỏ để Vercel cấp SSL thuận lợi; nếu bật Proxy mây cam sau đó thì chọn **SSL/TLS → Full (strict)**)*.
4. **Khóa URL chính thức & Nghiệm thu**:
   - Khi Vercel báo domain **Valid Configuration** (đã có HTTPS), thêm biến `AUTH_URL=https://hunglien.com.vn` vào **Settings → Environment Variables (Production)** rồi nhấn **Redeploy**.
   - Truy cập `https://hunglien.com.vn`, đăng nhập kiểm tra phân quyền RBAC, 1 tài khoản/1 thiết bị, CRUD Lô hàng/Điều xe và xuất Excel/PDF.

---

## 🛠 Phần I — Hướng dẫn dành cho Builder / Developer

### 1. Yêu cầu môi trường
- **Node.js** `>= 18.17.0` (khuyến nghị Node.js LTS `20+` hoặc `22+`).
- **npm** đi kèm Node.js và **Git**.
- Chuỗi kết nối PostgreSQL trên **Neon Cloud** (hoặc PostgreSQL cục bộ).

### 2. Cài đặt & Cấu hình

#### Bước 1: Clone mã nguồn và cài thư viện
```bash
git clone https://github.com/CrisDevil222/tms-system.git
cd tms-system
npm install
```
*(Nếu gặp xung đột peer dependency khi cài trên một số môi trường, có thể chạy `npm install --legacy-peer-deps`.)*

#### Bước 2: Tạo file `.env`
Tạo file `.env` ở thư mục gốc dự án (ngang hàng `package.json`) với nội dung mẫu:
```env
AUTH_SECRET="<CHUỖI_BÍ_MẬT_NGẪU_NHIÊN_32_BYTE_HEX>"
DATABASE_URL="postgresql://<USER>:<PASSWORD>@<HOST>/<DB_NAME>?sslmode=require&pgbouncer=true"
```
> **Lưu ý:** Không commit file `.env` lên Git. Liên hệ Admin dự án để lấy `DATABASE_URL` khi làm việc chung database trên Neon Cloud.

#### Bước 3: Đồng bộ Prisma Client & Schema
```bash
# Sinh Prisma Client theo prisma/schema.prisma
npx prisma generate

# (Chỉ chạy khi bạn vừa sửa prisma/schema.prisma và cần đẩy thay đổi lên DB)
npx prisma db push
```

#### Bước 4: Khởi chạy server phát triển
```bash
npm run dev
```
Truy cập ứng dụng tại `http://localhost:3000`.

---

### 3. Các lệnh phát triển & vận hành

| Lệnh | Mô tả |
| :--- | :--- |
| `npm run dev` | Chạy Next.js development server tại cổng `3000` |
| `npm run build` | Chạy `prisma generate` và build bản production |
| `npm run start` | Khởi chạy server production sau khi đã build |
| `npm run lint` | Kiểm tra quy chuẩn mã nguồn với ESLint |
| `npx tsc --noEmit` | Kiểm tra kiểu dữ liệu TypeScript toàn dự án |
| `npx prisma studio` | Mở giao diện trực quan xem/sửa dữ liệu DB trên trình duyệt |
| `npm run import:lo-hang` | Chạy script import dữ liệu lô hàng (`scripts/import-lo-hang.ts`) |
| `npm run export:seed` | Chạy script export dữ liệu seed (`scripts/export-seed-data.ts`) |

---

### 4. Cấu trúc thư mục dự án

```text
c:\project2
├── prisma/
│   ├── schema.prisma              # Định nghĩa toàn bộ bảng CSDL (LoHang, Xe, TaiXe, KhachHang, User, VaiTro, PhanQuyen...)
│   └── seed.ts                    # Script khởi tạo dữ liệu mẫu
├── scripts/                       # Các script import/export dữ liệu
├── src/
│   ├── auth.ts                    # Cấu hình NextAuth v5 (Credentials, JWT, single-session token)
│   ├── auth.config.ts             # Cấu hình route bảo vệ & callback cơ bản
│   ├── lib/
│   │   ├── prisma.ts              # Khởi tạo Prisma Client singleton
│   │   └── checkPermission.ts     # Helper kiểm tra quyền RBAC, Admin & activeSessionToken trên API
│   ├── hooks/
│   │   ├── usePermissions.tsx     # PermissionProvider, hook can(maChucNang, action) & auto-logout khi login nơi khác
│   │   └── useMouseDragScroll.ts  # Hỗ trợ kéo-cuộn ngang cho bảng dữ liệu lớn
│   ├── components/
│   │   └── ui/                    # Sidebar, PageHeader, DataTable, FormModal, Combobox, DuplicateAlertPopup...
│   └── app/
│       ├── (auth)/login/          # Trang đăng nhập
│       ├── (main)/                # Toàn bộ các trang nghiệp vụ sau khi đăng nhập
│       │   ├── page.tsx           # Tổng quan (Dashboard & Cảnh báo cần xử lý)
│       │   ├── lo-hang/           # Quản lý Lô hàng (Bảng 21 cột, Modal 3 bước, Bộ lọc)
│       │   ├── dieu-xe/           # Quản lý Điều xe (Gán xe nội bộ / Thuê ngoài)
│       │   ├── ghep-xe-tai-xe/    # Ghép mặc định Xe - Tài xế - Rơ-mooc
│       │   ├── quan-ly-cont/      # Quản lý trạng thái container
│       │   ├── khach-hang/        # Danh mục Khách hàng (tên in hoa, địa chỉ ĐKKD & giao hàng)
│       │   ├── xe/, ro-mooc/, tai-xe/, cang-depot/, tuyen-duong/, hang-tau/, dai-ly/, nha-thau/...
│       │   ├── cau-hinh/          # Quản lý Người dùng, Vai trò, Phân quyền & Thông tin công ty
│       │   └── ...                # Nhiên liệu, Kế toán, Báo cáo, Mẫu đơn phiếu
│       └── api/                   # REST API Route Handlers tương ứng cho từng phân hệ
└── next.config.ts                 # Cấu hình Next.js (Puppeteer external packages, allowedDevOrigins)
```

---

### 5. Cơ chế Bảo mật, Phân quyền & Phiên đăng nhập

1. **Phân quyền RBAC 6 hành động (`PhanQuyen`)**:
   - Mỗi vai trò (`VaiTro`) được cấp quyền chi tiết theo từng chức năng (`ChucNang`): `xem`, `them`, `sua`, `xoa`, `inAn`, `xuatDuLieu`, `toanQuyen`.
   - **Backend (`checkPermission`)**: Mọi API nghiệp vụ đều kiểm tra quyền trực tiếp từ DB (`src/lib/checkPermission.ts`). Riêng `/api/lo-hang/[id]` phân tách rõ quyền **Lô hàng** (`lo_hang`) và **Điều xe** (`dieu_xe`) khi gán xe.
   - **Frontend (`usePermissions`)**: Ẩn/khóa các nút chức năng, thao tác double-click và sửa nhanh khi tài khoản không có quyền tương ứng.
2. **Giới hạn phạm vi ngày thao tác**:
   - Tài khoản **Admin** xem toàn bộ dữ liệu lịch sử và tương lai.
   - Các tài khoản khác trên màn hình **Lô hàng** và **Điều xe** chỉ xem và lọc trong cửa sổ **`D - 5` đến `D + 7`** (tính theo ngày hiện tại `D` giờ Việt Nam UTC+7).
3. **Một tài khoản — Một thiết bị/trình duyệt (`activeSessionToken`)**:
   - Khi đăng nhập, hệ thống sinh mã phiên `activeSessionToken` mới lưu vào bảng `User` và gắn vào JWT.
   - Nếu cùng tài khoản đăng nhập trên máy/trình duyệt khác, phiên cũ bị vô hiệu hóa ở API và trình duyệt cũ sẽ tự động thông báo và đăng xuất về `/login`.

---

### 6. Khắc phục lỗi thường gặp (Troubleshooting)

1. **Lỗi Prisma Client không khớp schema (`Cannot read properties of undefined` / `Unknown field`)**:
   - Chạy lại `npx prisma generate` sau mỗi lần `git pull` có thay đổi ở `prisma/schema.prisma`.
2. **Lỗi `[auth][error] MissingSecret` hoặc đăng nhập bị văng ra**:
   - Kiểm tra file `.env` có biến `AUTH_SECRET` hợp lệ chưa.
3. **Lỗi font tiếng Việt (Mojibake) khi sửa code**:
   - Đảm bảo editor (VS Code) luôn mở và lưu file ở chuẩn **UTF-8**.
4. **Thay đổi phân quyền trên Admin nhưng tài khoản kia chưa thấy ẩn/hiện menu ngay**:
   - Tài khoản đang thử nghiệm cần tải lại trang (`F5`) để làm mới quyền từ `/api/auth/my-permissions`.

---

## 📖 Phần II — Hướng dẫn sử dụng cho Người dùng cơ bản

### 1. Đăng nhập & Quy tắc bảo mật tài khoản
- Mở trình duyệt và truy cập địa chỉ hệ thống, nhập **Email** và **Mật khẩu** được Admin cấp để đăng nhập.
- **Lưu ý quan trọng:** Mỗi tài khoản chỉ được phép đăng nhập trên **1 máy / 1 trình duyệt tại một thời điểm**. Nếu bạn dùng cùng tài khoản để đăng nhập ở thiết bị khác, phiên làm việc trên máy trước sẽ tự động bị đăng xuất.

---

### 2. Trang Tổng quan (Dashboard)
Sau khi đăng nhập, màn hình **Tổng quan** hiển thị:
- **Các thẻ thống kê nhanh**: Tổng số lô hàng, Chưa gán xe, Đang vận chuyển, Hoàn tất, Xe đang hoạt động, Tài xế làm việc (bấm vào thẻ để đi thẳng tới màn hình tương ứng).
- **Biểu đồ số lô hàng theo tháng** & **Top 5 Khách hàng** theo năm được chọn.
- **Cảnh báo cần xử lý**:
  - Tự động phát hiện và báo lỗi **trùng `SEAL #`** giữa các lô hàng (bấm *Kiểm tra* để mở danh sách Lô hàng).
  - Cảnh báo xe sắp hết hạn đăng kiểm, tài xế sắp hết hạn GPLX / hợp đồng.

---

### 3. Phân hệ Điều hành: Lô hàng (`/lo-hang`)

#### a) Thêm mới lô hàng (3 bước)
Bấm nút **+ Thêm** trên thanh công cụ để mở biểu mẫu 3 bước:
1. **Thông tin chung 1**:
   - Chọn **Khách hàng (*)** (tên khách hàng tự động viết HOA; nếu khách gấp chưa kịp tạo danh mục, có thể chọn **`UNNAMED`**).
   - Khi chọn Khách hàng, hệ thống **tự động điền Tuyến đường vận chuyển** mặc định từ địa chỉ giao hàng của khách (bạn vẫn có thể sửa lại trực tiếp nếu chuyến này giao điểm khác).
   - Chọn **Phân loại** (`Nhập FCL`, `Nhập LCL`, `Xuất FCL`, `Xuất LCL`, `Nội địa`, `Chuyển kho`, `Chỉ định`), nhập **Booking / Bill (*)**, **Số tờ khai**, chọn **Đại lý**, **Hãng tàu**, **Cảng nâng**, **Cảng hạ / CFS**, **Ngày kế hoạch**, **Giờ giao** (`00h`–`23h`), **Ghi chú**.
   - Tích ô **Đánh dấu là Hàng chỉ định** nếu cần ưu tiên: toàn bộ dòng lô hàng đó sẽ được **bôi vàng** trên bảng.
2. **Thông tin chung 2**:
   - Chọn **Loại xe / Cont** (`20DC`, `40DC`, `40HC`, `40SOC`, `45HC`, xe tải `1.25T`–`14T`, hoặc nhập tự do) và **Số lượng**.
   - Có thể bấm **+ Thêm mới** để khai báo nhiều loại xe trong cùng 1 lần tạo (hệ thống sẽ tách thành các lô hàng độc lập).
3. **Thông tin chung 3** *(Tùy chọn, không bắt buộc)*:
   - Nhập nhanh **`Chi tiết hàng/CON'T #`** và **`SEAL #`** cho từng xe/cont tương ứng rồi bấm **Lưu lại**.

#### b) Các thao tác khác trên bảng Lô hàng
- **Sửa lô hàng**: Chọn 1 dòng rồi bấm **Sửa** hoặc **double-click** trực tiếp vào dòng đó.
- **Copy lô hàng**: Chọn 1 dòng rồi bấm **Copy**. Hệ thống sẽ nhân bản lô hàng và mở form yêu cầu **đổi sang Ngày kế hoạch mới** trước khi cho phép lưu.
- **Cảnh báo trùng `SEAL #`**: Nếu 2 lô hàng trở lên có cùng `SEAL #`, popup cảnh báo sẽ hiện ở góc trên bên trái và các dòng vi phạm sẽ được **tô đỏ**.
- **Sửa nhanh SĐT lái xe**: Bấm trực tiếp vào ô `SĐT lái xe` trên bảng để nhập/sửa số điện thoại (hiển thị dạng `XXXX-XXX-XXX`).
- **Bộ lọc**: Bấm **Bộ lọc** để lọc theo *Tìm kiếm*, *Từ ngày / Đến ngày*, *Khách hàng*, *Số tờ khai*, *Booking/Bill*, *Chi tiết hàng/CON'T #*, *SEAL #*, và *Phân loại*.
- **In lệnh / Xuất Excel / Gọn-Thoáng**: Hỗ trợ in lệnh vận chuyển cho lô đã chọn, xuất CSV/Excel và chuyển đổi độ giãn dòng bảng.
- **Cột Sale**: Tự động ghi nhận tên viết tắt tài khoản đã nhập lô (ví dụ `CSKH1`).

---

### 4. Phân hệ Điều hành: Điều xe (`/dieu-xe`)
- Mặc định hiển thị **Tất cả** lô hàng (với tài khoản thường sẽ giới hạn trong khoảng **`D - 5` đến `D + 7`**).
- **Bộ lọc**: Lọc nhanh theo *Trạng thái gán xe* (`Tất cả`, `Chưa gán xe`, `Đã gán xe`), *Nhà xe*, *BKS*, *Tên lái xe*, *Khách hàng*, *Phân loại*, *Ngày*.
- **Gán xe / Sửa gán xe**: Chọn dòng rồi bấm **Gán xe** (hoặc **double-click**):
  - **Nhà xe nội bộ (`VTHL`)**: Chọn **Xe** (biển số chuẩn `XXX-XXX.XX`). Nếu xe đã được cấu hình trong mục *Ghép Xe - Tài xế*, hệ thống tự động điền **Tài xế**, **Rơ-mooc** và **SĐT lái xe** (`XXXX-XXX-XXX`).
  - **Thuê ngoài**: Chọn **Tên nhà xe ngoài** từ danh sách nhà thầu (có sẵn `SUB` cho nhà thầu chưa phân loại), nhập biển số xe theo 3 khung chuẩn **`XXX - XXX . XX`** (ví dụ `29C - 355 . 67`) và **Tên lái xe**.

---

### 5. Phân hệ Danh mục
Vào nhóm **Danh mục** ở thanh menu bên trái để quản lý ngân hàng dữ liệu dùng chung:
- **Khách hàng (`/khach-hang`)**: Quản lý tên viết tắt, tên đầy đủ (tự động viết HOA), **Địa chỉ giao hàng thường xuyên** (dùng để tự động điền Tuyến đường khi tạo lô hàng), Địa chỉ ĐKKD, hợp đồng, MST.
- **Danh sách phương tiện (`/xe`)**, **Rơ-mooc (`/ro-mooc`)**, **Tài xế (`/tai-xe`)**: Quản lý đầu xe, rơ-mooc, SĐT tài xế và hạn đăng kiểm/GPLX/hợp đồng.
- **Cảng/Depot (`/cang-depot`)**, **Hãng tàu (`/hang-tau`)**, **Đại lý (`/dai-ly`)**, **Danh sách nhà thầu (`/nha-thau`)**: Quản lý các giá trị sổ xuống trên form Lô hàng và Điều xe (có sẵn giá trị mặc định `-` và `SUB`).
- **Tuyến đường**, **Hàng hóa**, **Giá cước vỏ cont**, **Tỷ giá**.

---

### 6. Nhiên liệu, Kế toán, Báo cáo & Cấu hình
- **Nhiên liệu**: Quản lý *Định mức dầu*, *Giá dầu*, *Dầu cấp xe* và *Kho vật tư / Thay sửa chữa*.
- **Kế toán**: Theo dõi *Công nợ*, *Tạm ứng*, *Thu chi lái xe*, *Lương lái xe*.
- **Báo cáo**: Tổng hợp báo cáo *Doanh thu - Lợi nhuận*, *Công nợ*, *Lương lái xe*, *Sửa chữa*.
- **Cấu hình (`/cau-hinh`)** *(dành cho Admin)*: Tạo tài khoản người dùng, thiết lập **Vai trò** (như *CSKH*, *Điều hành*, *Kế toán*, *Quản lý*) và tick chọn chi tiết 6 quyền (*Xem, Thêm, Sửa, Xóa, In ấn, Xuất dữ liệu*) cho từng màn hình.

---

## 👥 Contributors
- **Son Pham Hoang** (`@CrisDevil222`)
- **Viet Anh Nguyen** (`@TreeAmI`)
