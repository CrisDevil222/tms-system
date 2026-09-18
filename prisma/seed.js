const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log("Bat dau seed du lieu...");

  // 1. Tao Roles
  let adminRole = await prisma.vaiTro.findFirst({ where: { tenVaiTro: "Quản trị viên (Admin)" } });
  if (!adminRole) {
    adminRole = await prisma.vaiTro.create({ data: { tenVaiTro: "Quản trị viên (Admin)", laHeThong: true } });
  }

  let ketoanRole = await prisma.vaiTro.findFirst({ where: { tenVaiTro: "Kế toán" } });
  if (!ketoanRole) {
    ketoanRole = await prisma.vaiTro.create({ data: { tenVaiTro: "Kế toán", laHeThong: false } });
  }
  console.log("Da tao Vai tro");

  // 2. Tao Users
  const adminPassword = await bcrypt.hash("Admin@123", 10);
  await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: { password: adminPassword, vaiTroId: adminRole.id, hoTen: "Admin User", name: "Admin User" },
    create: { 
      name: "Admin User", 
      hoTen: "Admin User",
      email: "admin@demo.com", 
      password: adminPassword, 
      vaiTroId: adminRole.id 
    },
  });

  const ketoanPassword = await bcrypt.hash("Ketoan@123", 10);
  await prisma.user.upsert({
    where: { email: "ketoan@demo.com" },
    update: { password: ketoanPassword, vaiTroId: ketoanRole.id, hoTen: "Ke Toan User", name: "Ke Toan User" },
    create: { 
      name: "Ke Toan User", 
      hoTen: "Ke Toan User",
      email: "ketoan@demo.com", 
      password: ketoanPassword, 
      vaiTroId: ketoanRole.id 
    },
  });
  console.log("Da tao Users: admin@demo.com, ketoan@demo.com");

  // 3. Danh sach tat ca tinh nang de phan quyen
  const chucNangs = [
    "lo_hang", "dieu_xe", "quan_ly_cont", "mau_don_phieu", 
    "khach_hang", "xe", "romooc", "tai_xe", "cang_depot", 
    "tuyen_duong", "hang_tau", "hang_hoa", "gia_cuoc_vo_cont",
    "ty_gia_tien_te", "dinh_muc_dau", "gia_dau", "dau_cap_xe",
    "vat_tu_phu_tung", "xuat_kho", "thay_sua_chua", "quan_ly_qua_han"
  ];

  // Xoa quyen cu cua ke toan de seed lai sach se
  await prisma.phanQuyen.deleteMany({ where: { vaiTroId: ketoanRole.id } });

  for (const cn of chucNangs) {
    await prisma.phanQuyen.create({
      data: {
        vaiTroId: ketoanRole.id,
        maChucNang: cn,
        choPhepXem: true,
        choPhepThem: false,
        choPhepSua: false,
        choPhepXoa: false,
      }
    });
  }
  console.log("Da seed Phan Quyen (Ke toan chi duoc XEM)");
  console.log("Seed hoan tat!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
