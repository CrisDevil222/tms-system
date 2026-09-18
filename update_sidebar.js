const fs = require('fs');
let code = fs.readFileSync('C:/project2/src/components/ui/Sidebar.tsx', 'utf-8');

const suaChuaSection = `
  {
    title: "Sửa chữa",
    icon: <Wrench className="w-5 h-5" />,
    items: [
      { label: "Vật tư & Phụ tùng", href: "/vat-tu-phu-tung", module: "vat_tu_phu_tung", action: "xem" },
      { label: "Xuất kho", href: "/xuat-kho", module: "xuat_kho", action: "xem" },
      { label: "Thay thế sửa chữa", href: "/thay-sua-chua", module: "thay_sua_chua", action: "xem" },
      { label: "Quản lý quá hạn", href: "/quan-ly-qua-han", module: "quan_ly_qua_han", action: "xem" },
    ]
  },
`;

if (!code.includes('Vật tư & Phụ tùng')) {
  // Add Wrench icon to imports if not exists
  if (!code.includes('Wrench')) {
    code = code.replace(/import {([^}]+)} from "lucide-react";/, (match, p1) => {
      return `import { Wrench, ${p1.trim()} } from "lucide-react";`;
    });
  }
  
  // Insert before Dashboard (or at the end of the array)
  // Let's find the closing bracket of MENU_ITEMS and append before it
  // Wait, MENU_ITEMS is defined as a const array.
  // We can inject it right after the `Danh mục` section.
  const danhMucIndex = code.indexOf('title: "Danh mục"');
  if (danhMucIndex > -1) {
    // Find the end of Danh mục block by looking for the next `{ title:` or `];`
    const nextSectionIndex = code.indexOf('{', danhMucIndex + 10);
    // Actually, inserting it at the end of MENU_ITEMS is safer.
    code = code.replace(/(const MENU_ITEMS = \[[\s\S]*?)(\s*\];)/, `$1${suaChuaSection}$2`);
  }
  
  fs.writeFileSync('C:/project2/src/components/ui/Sidebar.tsx', code, 'utf-8');
}
