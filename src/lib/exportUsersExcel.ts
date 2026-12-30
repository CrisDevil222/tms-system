import ExcelJS from "exceljs";

export interface ExportUserExcelRow {
  email: string;
  hoTen: string;
  roleLabel: string;
  passwordDisplay: string;
  hasPassword: boolean;
}

export async function buildUsersExcelBuffer(
  rows: ExportUserExcelRow[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Danh sách tài khoản", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = ["Email", "Họ tên", "Vai trò", "Mật khẩu"];
  const widths = [34, 28, 26, 30];

  sheet.columns = headers.map((header, idx) => ({
    header,
    key: `col_${idx}`,
    width: widths[idx],
  }));

  const headerRow = sheet.getRow(1);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, color: { argb: "FF1E293B" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FF94A3B8" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length },
  };

  rows.forEach((item, index) => {
    const row = sheet.addRow([
      item.email,
      item.hoTen,
      item.roleLabel,
      item.passwordDisplay,
    ]);
    row.height = 22;

    const isZebra = index % 2 === 1;
    const rowBg = isZebra ? "FFF8FAFC" : "FFFFFFFF";

    row.eachCell((cell, colNumber) => {
      cell.numFmt = "@";
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: rowBg },
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: colNumber === 3 ? "center" : "left",
        wrapText: true,
      };

      if (colNumber === 4) {
        if (item.hasPassword) {
          cell.font = { bold: true, size: 10.5, color: { argb: "FF047857" } };
        } else {
          cell.font = { italic: true, size: 10, color: { argb: "FF64748B" } };
        }
      } else {
        cell.font = { size: 10.5, color: { argb: "FF1E293B" } };
      }
    });
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
