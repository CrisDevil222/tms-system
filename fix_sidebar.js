const fs = require('fs');
let code = fs.readFileSync('C:/project2/src/components/ui/Sidebar.tsx', 'utf-8');

const suaChuaItems = `
  { name: "Vật tư & Phụ tùng", href: "/vat-tu-phu-tung", icon: Wrench, maChucNang: "vat_tu_phu_tung" },
  { name: "Xuất kho", href: "/xuat-kho", icon: Wrench, maChucNang: "xuat_kho" },
  { name: "Thay thế sửa chữa", href: "/thay-sua-chua", icon: Wrench, maChucNang: "thay_sua_chua" },
  { name: "Quản lý quá hạn", href: "/quan-ly-qua-han", icon: Wrench, maChucNang: "quan_ly_qua_han" },
`;

if (!code.includes('Vật tư & Phụ tùng')) {
  // Find where Cấu hình is and insert right before it
  code = code.replace('{ name: "C?u hnh"', suaChuaItems + '\n  { name: "C?u hnh"');
  code = code.replace('{ name: "Cấu hình"', suaChuaItems + '\n  { name: "Cấu hình"');
  fs.writeFileSync('C:/project2/src/components/ui/Sidebar.tsx', code, 'utf-8');
}
