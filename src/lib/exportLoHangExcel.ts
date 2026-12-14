import * as XLSX from "xlsx";

function formatDateDMY(val: string | Date | null | undefined): string {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatBienSoXe(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return "";
  if (cleaned.includes("-") && cleaned.includes(".")) return cleaned;
  const alnum = cleaned.replace(/[^A-Z0-9]/g, "");
  const m = alnum.match(/^(\d{2}[A-Z]{1,2})(\d{3})(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}.${m[3]}`;
  const mShort = alnum.match(/^(\d{2}[A-Z]{1,2})(\d{4})$/);
  if (mShort) return `${mShort[1]}-${mShort[2]}`;
  return cleaned;
}

function formatPhoneDashed(raw?: string | null): string {
  if (!raw) return "-";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7, 10)}`;
  }
  if (digits.length > 7) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw.trim() || "-";
}

function formatPhanLoai(loaiHang?: string | null): string {
  const lh = (loaiHang || "").trim().toLowerCase();
  if (lh === "nhapfcl") return "Nhập FCL";
  if (lh === "nhaplcl") return "Nhập LCL";
  if (lh === "nhap" || lh === "nhap l") return "Nhập";
  if (lh === "xuatfcl") return "Xuất FCL";
  if (lh === "xuatlcl") return "Xuất LCL";
  if (lh === "xuat" || lh === "xuat l") return "Xuất";
  if (lh === "chuyenkho") return "Chuyển kho";
  if (lh === "chidinh") return "Chỉ định";
  return "Khác";
}

function formatNhaXe(row: any): string {
  if (row.tenNhaXeNgoai?.trim()) return row.tenNhaXeNgoai.trim();
  if (
    row.loaiNhaXeChuyen !== "thue_ngoai" &&
    (row.xeId || row.laiXeId || row.romoocId || row.trangThai !== "chua_gan_xe")
  ) {
    return "VTHL";
  }
  return "-";
}

function formatBks(row: any): string {
  const plate = formatBienSoXe(row.xe?.bienSoXe || row.bienSoXeNgoai);
  if (plate) return plate;
  if (row.loaiXeYeuCau === "xe_dau_keo") return "Đầu kéo";
  if (row.loaiXeYeuCau === "xe_tai") return "Xe tải";
  return "-";
}

function formatGhiChu(raw?: string | null): string {
  const s = (raw || "").trim();
  if (!s) return "-";
  if (/^Đã (cập nhật )?(gán|ghép) xe qua Điều xe$/i.test(s)) return "-";
  return s;
}

export function exportLoHangToExcel(data: any[], mode: "lo-hang" | "dieu-xe"): void {
  if (!data || data.length === 0) {
    alert("Không có dữ liệu để xuất");
    return;
  }

  const headers = [
    "STT",
    "NGÀY KH",
    "GIỜ KH",
    "TÊN KH",
    "LOẠI XE",
    "PHÂN LOẠI",
    ...(mode === "dieu-xe" ? ["TRẠNG THÁI"] : []),
    "SỐ TỜ KHAI",
    "BILL/BOOKING",
    "CHI TIẾT HÀNG/CON'T #",
    "SEAL #",
    "GW",
    "HÃNG TÀU",
    "CẢNG NÂNG",
    "TUYẾN ĐƯỜNG VẬN CHUYỂN",
    "CẢNG HẠ",
    "NHÀ XE",
    "BKS",
    "TÊN LÁI XE",
    "SĐT LÁI XE",
    "DEM/DET/CY",
    "GHI CHÚ",
    "SALE",
  ];

  const rows = data.map((row, index) => [
    index + 1,
    formatDateDMY(row.ngayKeoVe),
    row.gioHenLay || "-",
    row.tenKhachHang || "-",
    row.loaiCont || "-",
    formatPhanLoai(row.loaiHang),
    ...(mode === "dieu-xe"
      ? [row.trangThai === "chua_gan_xe" ? "Chưa gán xe" : "Đã gán xe"]
      : []),
    row.soToKhai || "-",
    row.soBookBill || "-",
    row.soChi || "-",
    row.soSeal || "-",
    row.hangTau?.tenHangTau || "-",
    row.daiLy || "-",
    row.cangNangText || row.cangNang?.tenCang || "-",
    row.diemDongTraHang || "-",
    row.cangHaText || row.cangHa?.tenCang || "-",
    formatNhaXe(row),
    formatBks(row),
    row.laiXeName || "-",
    formatPhoneDashed(row.sdtLaiXeNhanh),
    row.demDetCy || "-",
    formatGhiChu(row.ghiChu),
    row.saleName || "-",
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws["!cols"] = headers.map((h, colIdx) => {
    let maxLen = h.length;
    for (const r of rows) {
      const len = String(r[colIdx] ?? "").length;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(Math.max(maxLen + 2, 8), 45) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, mode === "dieu-xe" ? "DieuXe" : "LoHang");

  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate()
  ).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  const fileName =
    mode === "dieu-xe" ? `Danh_sach_dieu_xe_${stamp}.xlsx` : `Danh_sach_lo_hang_${stamp}.xlsx`;

  XLSX.writeFile(wb, fileName);
}
