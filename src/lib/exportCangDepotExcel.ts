import ExcelJS from "exceljs";

export interface ExportCangDepotRow {
  id?: number;
  tenCang: string;
  loai?: string | null;
  diaChi?: string | null;
}

export async function exportCangDepotToExcel(
  rows: ExportCangDepotRow[]
): Promise<void> {
  if (!rows || rows.length === 0) {
    alert("Không có dữ liệu để xuất");
    return;
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Cảng - Depot", {
    views: [{ state: "frozen", ySplit: 1, showGridLines: true }],
  });

  // Khớp đúng 3 cột dữ liệu hiển thị trên bảng web (/cang-depot)
  const headers = ["TÊN CẢNG", "LOẠI", "ĐỊA CHỈ"];

  const maxLengths = headers.map((h) => h.length);
  const formattedRows = rows.map((item) => {
    const tenCang = item.tenCang ?? "";
    const loai = item.loai || "-";
    const diaChi = item.diaChi || "-";
    const values = [tenCang, loai, diaChi];

    values.forEach((val, idx) => {
      const longestLine = String(val)
        .split(/\r?\n/)
        .reduce((max, line) => Math.max(max, line.length), 0);
      if (longestLine > maxLengths[idx]) {
        maxLengths[idx] = longestLine;
      }
    });

    return values;
  });

  const minWidths = [24, 16, 28];
  sheet.columns = headers.map((header, idx) => ({
    header,
    key: `col_${idx}`,
    width: Math.min(Math.max(maxLengths[idx] + 5, minWidths[idx]), 60),
  }));

  // Header style khớp với <thead className="text-xs text-slate-700 bg-slate-50 uppercase font-semibold border-b border-gray-200">
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF334155" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF8FAFC" }, // bg-slate-50
    };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: false };
    cell.border = {
      top: { style: "thin", color: { argb: "FFE5E7EB" } },
      bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
      left: { style: "thin", color: { argb: "FFE5E7EB" } },
      right: { style: "thin", color: { argb: "FFE5E7EB" } },
    };
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length },
  };

  formattedRows.forEach((values) => {
    const row = sheet.addRow(values);
    const maxLines = values.reduce((max, val) => {
      const count = String(val).split(/\r?\n/).length;
      return Math.max(max, count);
    }, 1);
    row.height = Math.max(24, maxLines * 16 + 8);

    row.eachCell((cell, colNumber) => {
      cell.numFmt = "@";
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFFFFFF" }, // bg-white giống DataTable web
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFF3F4F6" } },
        bottom: { style: "thin", color: { argb: "FFF3F4F6" } },
        left: { style: "thin", color: { argb: "FFE5E7EB" } },
        right: { style: "thin", color: { argb: "FFE5E7EB" } },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: "left",
        wrapText: true,
      };
      // Tên cảng: text-gray-800 (#1F2937), Loại & Địa chỉ: text-gray-700 (#374151)
      cell.font = {
        name: "Arial",
        size: 10.5,
        color: { argb: colNumber === 1 ? "FF1F2937" : "FF374151" },
      };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const filename = `danh-sach-cang-depot-${yyyy}-${mm}-${dd}.xlsx`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
