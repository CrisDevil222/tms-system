
const fs = require("fs");
const path = "C:/project2/src/app/(main)/ty-gia-tien-te/components/TyGiaTienTeTable.tsx";
let content = fs.readFileSync(path, "utf-8");

content = content.replace(
  `columnHelper.accessor("loaiTienTe", { header: "Loại tiền tệ", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("tyGia", { header: "Tỷ giá", cell: (info) => info.getValue()?.toLocaleString() || "-" }),`,
  `columnHelper.accessor("loaiTienTe", { header: "Loại tiền tệ", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("donViQuyDoi", { header: "Đơn vị quy đổi", cell: (info) => info.getValue() || "VND" }),
    columnHelper.accessor("tyGia", { 
      header: "Tỷ giá", 
      cell: (info) => {
        const row = info.row.original;
        const val = info.getValue();
        if (!val) return "-";
        return \`1 \${row.loaiTienTe || "?"} = \${val.toLocaleString()} \${row.donViQuyDoi || "VND"}\`;
      } 
    }),`
);

fs.writeFileSync(path, content, "utf-8");

