import ExcelJS from "exceljs";

export interface ExportUserRow {
  id: number;
  email: string;
  hoTen: string;
  vaiTro: string;
  vaiTroRef?: {
    tenVaiTro: string;
    laHeThong: boolean;
  } | null;
}

export async function exportUsersToExcel(
  users: ExportUserRow[],
  sessionPasswords: Record<number, string>
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Danh sách tài khoản", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = ["Email", "Họ tên", "Vai trò", "Mật khẩu"];
  const widths = [34, 28, 26, 28];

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

  users.forEach((user, index) => {
    const roleLabel =
      user.vaiTroRef?.tenVaiTro || (user.vaiTro === "admin" ? "Admin" : "Nhân viên");
    const knownPwd = sessionPasswords[user.id];
    const passwordDisplay = knownPwd || "(Đã mã hóa bảo mật)";

    const row = sheet.addRow([user.email, user.hoTen, roleLabel, passwordDisplay]);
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
        if (knownPwd) {
          cell.font = { bold: true, size: 10.5, color: { argb: "FF047857" } };
        } else {
          cell.font = { italic: true, size: 10, color: { argb: "FF64748B" } };
        }
      } else {
        cell.font = { size: 10.5, color: { argb: "FF1E293B" } };
      }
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
  const filename = `danh-sach-tai-khoan-${yyyy}-${mm}-${dd}.xlsx`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
