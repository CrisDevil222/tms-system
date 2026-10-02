-- CreateTable
CREATE TABLE "LoHang" (
    "id" SERIAL NOT NULL,
    "maLo" TEXT NOT NULL,
    "saleId" INTEGER,
    "saleName" TEXT,
    "maKhachHang" TEXT,
    "tenKhachHang" TEXT,
    "ngayDongTraHang" TIMESTAMP(3),
    "ngayKeoVe" TIMESTAMP(3),
    "gioHenLay" TEXT,
    "maChuyenGhep" TEXT,
    "trangThai" TEXT NOT NULL DEFAULT 'chua_gan_xe',
    "tenHangHoa" TEXT NOT NULL,
    "soBookBill" TEXT,
    "soToKhai" TEXT,
    "soChi" TEXT,
    "daiLy" TEXT,
    "loaiCont" TEXT,
    "loaiHangHoa" TEXT,
    "loaiHang" TEXT,
    "isHangChiDinh" BOOLEAN NOT NULL DEFAULT false,
    "giaCuocVanChuyen" DOUBLE PRECISION,
    "soLuongCont20" INTEGER DEFAULT 0,
    "soLuongCont40" INTEGER DEFAULT 0,
    "soLuongCont45" INTEGER DEFAULT 0,
    "baiNang" TEXT,
    "hangTauId" INTEGER,
    "cangNangId" INTEGER,
    "cangHaId" INTEGER,
    "diemDongTraHang" TEXT,
    "xeId" INTEGER,
    "laiXeId" INTEGER,
    "laiXeName" TEXT,
    "romoocId" INTEGER,
    "thoiGianHaCont" TIMESTAMP(3),
    "diaDiemHaCont" TEXT,
    "anhBienBanUrl" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "LoHang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LichSuTrangThai" (
    "id" SERIAL NOT NULL,
    "loHangId" INTEGER NOT NULL,
    "trangThaiCu" TEXT,
    "trangThaiMoi" TEXT NOT NULL,
    "nguoiThucHien" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LichSuTrangThai_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MauDonPhieu" (
    "id" SERIAL NOT NULL,
    "tenMau" TEXT NOT NULL,
    "loaiMau" TEXT NOT NULL,
    "trangThaiKichHoat" BOOLEAN NOT NULL DEFAULT true,
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "MauDonPhieu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MauDonPhieuVersion" (
    "id" SERIAL NOT NULL,
    "mauDonPhieuId" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "noiDungTemplate" TEXT NOT NULL,
    "danhSachBienDongDuoc" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MauDonPhieuVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LichSuXuatPhieu" (
    "id" SERIAL NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" INTEGER NOT NULL,
    "nguoiXuat" TEXT,
    "fileLink" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LichSuXuatPhieu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Xe" (
    "id" SERIAL NOT NULL,
    "bienSoXe" TEXT NOT NULL,
    "loaiXe" TEXT,
    "trongTai" DOUBLE PRECISION,
    "namSanXuat" INTEGER,
    "trangThai" TEXT NOT NULL DEFAULT 'hoat_dong',
    "loaiPhuongTien" TEXT,
    "soKhung" TEXT,
    "soMay" TEXT,
    "nhanHieu" TEXT,
    "thoiHanDangKiem" TIMESTAMP(3),
    "loaiNhaXe" TEXT NOT NULL DEFAULT 'noi_bo',
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Xe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoMooc" (
    "id" SERIAL NOT NULL,
    "bienSoRoMooc" TEXT NOT NULL,
    "loaiRoMooc" TEXT,
    "trongTai" DOUBLE PRECISION,
    "trangThai" TEXT NOT NULL DEFAULT 'hoat_dong',
    "loaiPhuongTien" TEXT,
    "soKhung" TEXT,
    "nhanHieu" TEXT,
    "thoiHanDangKiem" TIMESTAMP(3),
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "RoMooc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaiXe" (
    "id" SERIAL NOT NULL,
    "hoTen" TEXT NOT NULL,
    "soDienThoai" TEXT,
    "soCCCD" TEXT,
    "soGPLX" TEXT,
    "hangGPLX" TEXT,
    "ngayHetHanGPLX" TIMESTAMP(3),
    "soHopDongLaoDong" TEXT,
    "ngayHetHanHopDong" TIMESTAMP(3),
    "soBaoHiemXaHoi" TEXT,
    "diaChi" TEXT,
    "diaChiDangKyKinhDoanh" TEXT,
    "diaChiGiaoHangChinh" TEXT,
    "soHopDongKinhTe" TEXT,
    "trangThai" TEXT NOT NULL DEFAULT 'dang_lam_viec',
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TaiXe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KhachHang" (
    "id" SERIAL NOT NULL,
    "maKhachHang" TEXT NOT NULL,
    "tenKhachHang" TEXT NOT NULL,
    "sdt" TEXT,
    "email" TEXT,
    "diaChi" TEXT,
    "maSoThue" TEXT,
    "tenXuatHoaDon" TEXT,
    "diaChiXuatHoaDon" TEXT,
    "diaChiGiaoHangChinh" TEXT,
    "soHopDongKinhTe" TEXT,
    "ngayKyHopDongKinhTe" TIMESTAMP(3),
    "ngayHetHanHopDongKinhTe" TIMESTAMP(3),
    "emailHoaDon" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "KhachHang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CangDepot" (
    "id" SERIAL NOT NULL,
    "tenCang" TEXT NOT NULL,
    "loai" TEXT,
    "diaChi" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CangDepot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TuyenDuong" (
    "id" SERIAL NOT NULL,
    "tenTuyen" TEXT NOT NULL,
    "diemDi" TEXT,
    "diemDen" TEXT,
    "khoangCachKm" DOUBLE PRECISION,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TuyenDuong_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HangTau" (
    "id" SERIAL NOT NULL,
    "tenHangTau" TEXT NOT NULL,
    "maHangTau" TEXT,
    "soDienThoai" TEXT,
    "diaChi" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HangTau_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "hoTen" TEXT NOT NULL,
    "matKhauHash" TEXT NOT NULL,
    "vaiTro" TEXT NOT NULL DEFAULT 'nhan_vien',
    "vaiTroId" INTEGER,
    "resetToken" TEXT,
    "resetTokenExpiry" TIMESTAMP(3),
    "trangThai" TEXT NOT NULL DEFAULT 'hoat_dong',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThongTinCongTy" (
    "id" SERIAL NOT NULL,
    "tenCongTy" TEXT,
    "diaChi" TEXT,
    "maSoThue" TEXT,
    "soDienThoai" TEXT,
    "email" TEXT,
    "logoUrl" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ThongTinCongTy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaiTro" (
    "id" SERIAL NOT NULL,
    "tenVaiTro" TEXT NOT NULL,
    "moTa" TEXT,
    "laHeThong" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VaiTro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChucNang" (
    "id" SERIAL NOT NULL,
    "maChucNang" TEXT NOT NULL,
    "tenChucNang" TEXT NOT NULL,
    "nhom" TEXT,
    "thuTu" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ChucNang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhanQuyen" (
    "id" SERIAL NOT NULL,
    "vaiTroId" INTEGER NOT NULL,
    "chucNangId" INTEGER NOT NULL,
    "xem" BOOLEAN NOT NULL DEFAULT false,
    "them" BOOLEAN NOT NULL DEFAULT false,
    "sua" BOOLEAN NOT NULL DEFAULT false,
    "xoa" BOOLEAN NOT NULL DEFAULT false,
    "inAn" BOOLEAN NOT NULL DEFAULT false,
    "xuatDuLieu" BOOLEAN NOT NULL DEFAULT false,
    "toanQuyen" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PhanQuyen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HangHoa" (
    "id" SERIAL NOT NULL,
    "tenHangHoa" TEXT NOT NULL,
    "donViTinh" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "HangHoa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DinhMucDau" (
    "id" SERIAL NOT NULL,
    "loaiXe" TEXT,
    "quangDuongKm" DOUBLE PRECISION,
    "dinhMucLit" DOUBLE PRECISION,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DinhMucDau_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiaDau" (
    "id" SERIAL NOT NULL,
    "ngayApDung" TIMESTAMP(3) NOT NULL,
    "giaLit" DOUBLE PRECISION NOT NULL,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiaDau_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiaCuocVoCont" (
    "id" SERIAL NOT NULL,
    "loaiCont" TEXT NOT NULL,
    "giaCuoc" DOUBLE PRECISION NOT NULL,
    "ngayApDung" TIMESTAMP(3),
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "GiaCuocVoCont_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TyGiaTienTe" (
    "id" SERIAL NOT NULL,
    "loaiTienTe" TEXT NOT NULL,
    "tyGia" DOUBLE PRECISION NOT NULL,
    "donViQuyDoi" TEXT NOT NULL DEFAULT 'VND',
    "ngayApDung" TIMESTAMP(3) NOT NULL,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TyGiaTienTe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DauCapXe" (
    "id" SERIAL NOT NULL,
    "xeId" INTEGER NOT NULL,
    "ngayCap" TIMESTAMP(3) NOT NULL,
    "soLit" DOUBLE PRECISION NOT NULL,
    "donGia" DOUBLE PRECISION,
    "thanhTien" DOUBLE PRECISION,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "DauCapXe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VatTuPhuTung" (
    "id" SERIAL NOT NULL,
    "loaiKho" TEXT,
    "loaiVatTu" TEXT,
    "maVatTu" TEXT NOT NULL,
    "tenVatTu" TEXT NOT NULL,
    "donViTinh" TEXT,
    "nhaCungCap" TEXT,
    "xuatXu" TEXT,
    "soLuongTon" INTEGER NOT NULL DEFAULT 0,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "VatTuPhuTung_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "XuatKho" (
    "id" SERIAL NOT NULL,
    "vatTuId" INTEGER NOT NULL,
    "ngayXuat" TIMESTAMP(3) NOT NULL,
    "soLuong" INTEGER NOT NULL,
    "xeId" INTEGER,
    "nguoiNhan" TEXT,
    "lyDoXuat" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "XuatKho_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThaySuaChua" (
    "id" SERIAL NOT NULL,
    "thangPhatSinh" TEXT NOT NULL,
    "soPhieu" TEXT NOT NULL,
    "ngaySua" TIMESTAMP(3) NOT NULL,
    "ngayThanhToan" TIMESTAMP(3),
    "xeId" INTEGER,
    "romoocId" INTEGER,
    "loaiSuaChua" TEXT,
    "noiSuaChua" TEXT,
    "tenHangMuc" TEXT NOT NULL,
    "soLuong" INTEGER NOT NULL DEFAULT 1,
    "donGia" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "thanhTien" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ThaySuaChua_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TamUng" (
    "id" SERIAL NOT NULL,
    "doiTuong" TEXT NOT NULL,
    "taiXeId" INTEGER,
    "tenNguoiNhan" TEXT,
    "ngayTamUng" TIMESTAMP(3) NOT NULL,
    "soTien" DOUBLE PRECISION NOT NULL,
    "lyDo" TEXT,
    "trangThai" TEXT NOT NULL DEFAULT 'chua_hoan_ung',
    "soTienDaHoan" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ngayHoanUng" TIMESTAMP(3),
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "TamUng_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CongNo" (
    "id" SERIAL NOT NULL,
    "khachHangId" INTEGER,
    "loaiCongNo" TEXT NOT NULL,
    "soTien" DOUBLE PRECISION NOT NULL,
    "soTienDaThanhToan" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ngayPhatSinh" TIMESTAMP(3) NOT NULL,
    "hanThanhToan" TIMESTAMP(3),
    "trangThai" TEXT NOT NULL DEFAULT 'chua_thanh_toan',
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "CongNo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThuChiLaiXe" (
    "id" SERIAL NOT NULL,
    "taiXeId" INTEGER NOT NULL,
    "loai" TEXT NOT NULL,
    "soTien" DOUBLE PRECISION NOT NULL,
    "ngay" TIMESTAMP(3) NOT NULL,
    "noiDung" TEXT,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ThuChiLaiXe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LuongLaiXe" (
    "id" SERIAL NOT NULL,
    "taiXeId" INTEGER NOT NULL,
    "thangLuong" TEXT NOT NULL,
    "luongCoBan" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tongThu" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tongChi" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tamUngTruLuong" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "thucLinh" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ngayThanhToan" TIMESTAMP(3),
    "trangThai" TEXT NOT NULL DEFAULT 'chua_thanh_toan',
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LuongLaiXe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GhepXeTaiXe" (
    "id" SERIAL NOT NULL,
    "xeId" INTEGER NOT NULL,
    "romoocId" INTEGER,
    "taiXeId" INTEGER,
    "ghiChu" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GhepXeTaiXe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LoHang_maLo_key" ON "LoHang"("maLo");

-- CreateIndex
CREATE UNIQUE INDEX "Xe_bienSoXe_key" ON "Xe"("bienSoXe");

-- CreateIndex
CREATE UNIQUE INDEX "RoMooc_bienSoRoMooc_key" ON "RoMooc"("bienSoRoMooc");

-- CreateIndex
CREATE UNIQUE INDEX "KhachHang_maKhachHang_key" ON "KhachHang"("maKhachHang");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_resetToken_key" ON "User"("resetToken");

-- CreateIndex
CREATE UNIQUE INDEX "VaiTro_tenVaiTro_key" ON "VaiTro"("tenVaiTro");

-- CreateIndex
CREATE UNIQUE INDEX "ChucNang_maChucNang_key" ON "ChucNang"("maChucNang");

-- CreateIndex
CREATE UNIQUE INDEX "PhanQuyen_vaiTroId_chucNangId_key" ON "PhanQuyen"("vaiTroId", "chucNangId");

-- CreateIndex
CREATE UNIQUE INDEX "VatTuPhuTung_maVatTu_key" ON "VatTuPhuTung"("maVatTu");

-- CreateIndex
CREATE UNIQUE INDEX "ThaySuaChua_soPhieu_key" ON "ThaySuaChua"("soPhieu");

-- CreateIndex
CREATE UNIQUE INDEX "LuongLaiXe_taiXeId_thangLuong_key" ON "LuongLaiXe"("taiXeId", "thangLuong");

-- CreateIndex
CREATE UNIQUE INDEX "GhepXeTaiXe_xeId_key" ON "GhepXeTaiXe"("xeId");

-- AddForeignKey
ALTER TABLE "LoHang" ADD CONSTRAINT "LoHang_hangTauId_fkey" FOREIGN KEY ("hangTauId") REFERENCES "HangTau"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoHang" ADD CONSTRAINT "LoHang_cangNangId_fkey" FOREIGN KEY ("cangNangId") REFERENCES "CangDepot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoHang" ADD CONSTRAINT "LoHang_cangHaId_fkey" FOREIGN KEY ("cangHaId") REFERENCES "CangDepot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LichSuTrangThai" ADD CONSTRAINT "LichSuTrangThai_loHangId_fkey" FOREIGN KEY ("loHangId") REFERENCES "LoHang"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MauDonPhieuVersion" ADD CONSTRAINT "MauDonPhieuVersion_mauDonPhieuId_fkey" FOREIGN KEY ("mauDonPhieuId") REFERENCES "MauDonPhieu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_vaiTroId_fkey" FOREIGN KEY ("vaiTroId") REFERENCES "VaiTro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhanQuyen" ADD CONSTRAINT "PhanQuyen_vaiTroId_fkey" FOREIGN KEY ("vaiTroId") REFERENCES "VaiTro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhanQuyen" ADD CONSTRAINT "PhanQuyen_chucNangId_fkey" FOREIGN KEY ("chucNangId") REFERENCES "ChucNang"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DauCapXe" ADD CONSTRAINT "DauCapXe_xeId_fkey" FOREIGN KEY ("xeId") REFERENCES "Xe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "XuatKho" ADD CONSTRAINT "XuatKho_vatTuId_fkey" FOREIGN KEY ("vatTuId") REFERENCES "VatTuPhuTung"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "XuatKho" ADD CONSTRAINT "XuatKho_xeId_fkey" FOREIGN KEY ("xeId") REFERENCES "Xe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThaySuaChua" ADD CONSTRAINT "ThaySuaChua_xeId_fkey" FOREIGN KEY ("xeId") REFERENCES "Xe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThaySuaChua" ADD CONSTRAINT "ThaySuaChua_romoocId_fkey" FOREIGN KEY ("romoocId") REFERENCES "RoMooc"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TamUng" ADD CONSTRAINT "TamUng_taiXeId_fkey" FOREIGN KEY ("taiXeId") REFERENCES "TaiXe"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CongNo" ADD CONSTRAINT "CongNo_khachHangId_fkey" FOREIGN KEY ("khachHangId") REFERENCES "KhachHang"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThuChiLaiXe" ADD CONSTRAINT "ThuChiLaiXe_taiXeId_fkey" FOREIGN KEY ("taiXeId") REFERENCES "TaiXe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LuongLaiXe" ADD CONSTRAINT "LuongLaiXe_taiXeId_fkey" FOREIGN KEY ("taiXeId") REFERENCES "TaiXe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GhepXeTaiXe" ADD CONSTRAINT "GhepXeTaiXe_xeId_fkey" FOREIGN KEY ("xeId") REFERENCES "Xe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GhepXeTaiXe" ADD CONSTRAINT "GhepXeTaiXe_romoocId_fkey" FOREIGN KEY ("romoocId") REFERENCES "RoMooc"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GhepXeTaiXe" ADD CONSTRAINT "GhepXeTaiXe_taiXeId_fkey" FOREIGN KEY ("taiXeId") REFERENCES "TaiXe"("id") ON DELETE SET NULL ON UPDATE CASCADE;
