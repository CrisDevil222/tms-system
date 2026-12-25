import ExcelJS from "exceljs";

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

function getPhanLoaiStyle(label: string): { bg: string; color: string } {
  switch (label) {
    case "Nhập FCL":
    case "Nhập":
      return { bg: "FFEFF6FF", color: "FF1D4ED8" }; // blue-50 / blue-700
    case "Nhập LCL":
      return { bg: "FFF0F9FF", color: "FF0369A1" }; // sky-50 / sky-700
    case "Xuất FCL":
    case "Xuất":
      return { bg: "FFECFDF5", color: "FF047857" }; // emerald-50 / emerald-700
    case "Xuất LCL":
      return { bg: "FFFFF1F2", color: "FFBE123C" }; // rose-50 / rose-700
    case "Chuyển kho":
      return { bg: "FFFAF5FF", color: "FF7E22CE" }; // purple-50 / purple-700
    case "Chỉ định":
      return { bg: "FFFFFBEB", color: "FFB45309" }; // amber-50 / amber-700
    default:
      return { bg: "FFF1F5F9", color: "FF475569" }; // slate-100 / slate-600
  }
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

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF94A3B8" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "medium", color: { argb: "FF64748B" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function getColumnLetter(colNum: number): string {
  let letter = "";
  let n = colNum;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

export async function exportLoHangToExcel(
  data: any[],
  mode: "lo-hang" | "dieu-xe"
): Promise<void> {
  if (!data || data.length === 0) {
    alert("Không có dữ liệu để xuất");
    return;
  }

  const isDieuXe = mode === "dieu-xe";
  const headers = [
    "STT",
    "NGÀY KH",
    "GIỜ KH",
    "TÊN KH",
    "LOẠI XE",
    "PHÂN LOẠI",
    ...(isDieuXe ? ["TRẠNG THÁI"] : []),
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

  const colCount = headers.length;
  const colIdxMap = {
    stt: 1,
    ngayKh: 2,
    gioKh: 3,
    tenKh: 4,
    loaiXe: 5,
    phanLoai: 6,
    trangThai: isDieuXe ? 7 : -1,
    soToKhai: isDieuXe ? 8 : 7,
    billBooking: isDieuXe ? 9 : 8,
    soChi: isDieuXe ? 10 : 9,
    soSeal: isDieuXe ? 11 : 10,
    gw: isDieuXe ? 12 : 11,
    hangTau: isDieuXe ? 13 : 12,
    cangNang: isDieuXe ? 14 : 13,
    tuyenDuong: isDieuXe ? 15 : 14,
    cangHa: isDieuXe ? 16 : 15,
    nhaXe: isDieuXe ? 17 : 16,
    bks: isDieuXe ? 18 : 17,
    tenLaiXe: isDieuXe ? 19 : 18,
    sdtLaiXe: isDieuXe ? 20 : 19,
    demDetCy: isDieuXe ? 21 : 20,
    ghiChu: isDieuXe ? 22 : 21,
    sale: isDieuXe ? 23 : 22,
  };

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(isDieuXe ? "DieuXe" : "LoHang", {
    views: [
      {
        state: "frozen",
        ySplit: 1,
        xSplit: isDieuXe ? 7 : 6,
        showGridLines: true,
      },
    ],
  });

  // Header row
  const headerRow = ws.addRow(headers);
  headerRow.height = 32;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FF1E293B" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" }, // slate-100
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = HEADER_BORDER;
  });

  // Auto-filter on header row
  ws.autoFilter = `A1:${getColumnLetter(colCount)}1`;

  const centeredCols = new Set<number>([
    colIdxMap.stt,
    colIdxMap.ngayKh,
    colIdxMap.gioKh,
    colIdxMap.loaiXe,
    colIdxMap.phanLoai,
    ...(isDieuXe ? [colIdxMap.trangThai] : []),
  ]);

  const textCols = new Set<number>([
    colIdxMap.soToKhai,
    colIdxMap.billBooking,
    colIdxMap.soSeal,
    colIdxMap.sdtLaiXe,
  ]);

  const wrapCols = new Set<number>([
    colIdxMap.tenKh,
    colIdxMap.soChi,
    colIdxMap.tuyenDuong,
    colIdxMap.ghiChu,
  ]);

  // Track max lengths for column widths
  const maxLengths = headers.map((h) => h.length);

  // Data rows
  data.forEach((row, index) => {
    const phanLoaiLabel = formatPhanLoai(row.loaiHang);
    const isChuaGan = row.trangThai === "chua_gan_xe";
    const isDupSeal =
      Array.isArray(row.duplicateFields) && row.duplicateFields.includes("soSeal");
    const isChiDinh = Boolean(row.isHangChiDinh);

    const rowValues = [
      index + 1,
      formatDateDMY(row.ngayKeoVe),
      row.gioHenLay || "-",
      row.tenKhachHang || "-",
      row.loaiCont || "-",
      phanLoaiLabel,
      ...(isDieuXe ? [isChuaGan ? "Chưa gán xe" : "Đã gán xe"] : []),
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
    ];

    rowValues.forEach((val, idx) => {
      const len = String(val ?? "").length;
      if (len > maxLengths[idx]) maxLengths[idx] = len;
    });

    const excelRow = ws.addRow(rowValues);
    excelRow.height = 22;

    const baseBg = isDupSeal
      ? "FFFEE2E2" // red-100 for duplicate seal warning
      : isChiDinh
        ? "FFFEF9C3" // yellow-100 for Hang chi dinh
        : index % 2 === 1
          ? "FFF8FAFC" // subtle zebra stripe (slate-50)
          : "FFFFFFFF";

    excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: baseBg },
      };
      cell.font = {
        name: "Arial",
        size: 9.5,
        bold:
          colNumber === colIdxMap.stt ||
          colNumber === colIdxMap.tenKh ||
          colNumber === colIdxMap.bks,
        color: {
          argb:
            colNumber === colIdxMap.tenKh
              ? "FF0F172A"
              : colNumber === colIdxMap.bks
                ? "FF1E293B"
                : colNumber === colIdxMap.ghiChu || colNumber === colIdxMap.sale
                  ? "FF475569"
                  : "FF334155",
        },
      };
      cell.alignment = {
        horizontal: centeredCols.has(colNumber) ? "center" : "left",
        vertical: "middle",
        wrapText: wrapCols.has(colNumber),
      };

      if (textCols.has(colNumber)) {
        cell.numFmt = "@";
      }

      // Phan loai badge colors matching LoHangTable.tsx
      if (colNumber === colIdxMap.phanLoai) {
        const badge = getPhanLoaiStyle(phanLoaiLabel);
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: badge.bg },
        };
        cell.font = {
          name: "Arial",
          size: 9,
          bold: true,
          color: { argb: badge.color },
        };
      }

      // Trang thai badge colors matching LoHangTable.tsx (dieu-xe)
      if (isDieuXe && colNumber === colIdxMap.trangThai) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: isChuaGan ? "FFFEF2F2" : "FFECFDF5" },
        };
        cell.font = {
          name: "Arial",
          size: 9,
          bold: true,
          color: { argb: isChuaGan ? "FFB91C1C" : "FF047857" },
        };
      }

      // Highlight duplicate SEAL # cell strongly
      if (isDupSeal && colNumber === colIdxMap.soSeal) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFECACA" },
        };
        cell.font = {
          name: "Arial",
          size: 9.5,
          bold: true,
          color: { argb: "FF991B1B" },
        };
      }
    });
  });

  // Set column widths proportional to web table
  ws.columns = headers.map((h, idx) => {
    const colNum = idx + 1;
    let w = Math.min(Math.max(maxLengths[idx] + 3, 8), 38);
    if (colNum === colIdxMap.stt) w = 6;
    else if (colNum === colIdxMap.ngayKh) w = 13;
    else if (colNum === colIdxMap.gioKh) w = 8;
    else if (colNum === colIdxMap.loaiXe) w = 9;
    else if (colNum === colIdxMap.phanLoai) w = 13;
    else if (colNum === colIdxMap.trangThai) w = 14;
    else if (colNum === colIdxMap.tuyenDuong) w = Math.min(Math.max(maxLengths[idx] + 3, 24), 42);
    else if (colNum === colIdxMap.tenLaiXe) w = Math.min(Math.max(maxLengths[idx] + 3, 18), 28);
    return { width: w };
  });

  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate()
  ).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  const fileName = isDieuXe
    ? `Danh_sach_dieu_xe_${stamp}.xlsx`
    : `Danh_sach_lo_hang_${stamp}.xlsx`;

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
