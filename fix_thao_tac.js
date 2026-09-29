const fs = require('fs');
const file = 'C:/project2/src/app/(main)/khach-hang/page.tsx';
let content = fs.readFileSync(file, 'utf8');

const regex = /const columns = useMemo\(\(\) => \[[\s\S]*?id: "actions",\s*header: "[^"]*",/;

const replacement = `  const columns = useMemo(() => [
    columnHelper.accessor("maKhachHang", { header: "Tên viết tắt", cell: (info) => <span className="font-medium text-gray-800 uppercase">{info.getValue()}</span> }),
    columnHelper.accessor("tenKhachHang", { header: "Tên đầy đủ", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("maSoThue", { header: "Mã số thuế", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("diaChi", { header: "Địa chỉ ĐKKD", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("soHopDongKinhTe", { header: "Số hợp đồng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("email", { header: "Liên hệ", cell: (info) => info.getValue() || "-" }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content, 'utf8');
