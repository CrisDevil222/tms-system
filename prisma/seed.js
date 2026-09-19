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
    update: { matKhauHash: adminPassword, vaiTroId: adminRole.id, hoTen: "Admin User", vaiTro: "admin" },
    create: { 
      hoTen: "Admin User",
      email: "admin@demo.com", 
      matKhauHash: adminPassword, 
      vaiTroId: adminRole.id,
      vaiTro: "admin"
    },
  });

  const ketoanPassword = await bcrypt.hash("Ketoan@123", 10);
  await prisma.user.upsert({
    where: { email: "ketoan@demo.com" },
    update: { matKhauHash: ketoanPassword, vaiTroId: ketoanRole.id, hoTen: "Ke Toan User", vaiTro: "nhan_vien" },
    create: { 
      hoTen: "Ke Toan User",
      email: "ketoan@demo.com", 
      matKhauHash: ketoanPassword, 
      vaiTroId: ketoanRole.id,
      vaiTro: "nhan_vien"
    },
  });
  console.log("Da tao Users: admin@demo.com, ketoan@demo.com");

  // 3. Danh sach ChucNang
  const chucNangs = [
    "lo_hang", "dieu_xe", "quan_ly_cont", "mau_don_phieu", 
    "khach_hang", "xe", "romooc", "tai_xe", "cang_depot", 
    "tuyen_duong", "hang_tau", "hang_hoa", "gia_cuoc_vo_cont",
    "ty_gia_tien_te", "dinh_muc_dau", "gia_dau", "dau_cap_xe",
    "vat_tu_phu_tung", "xuat_kho", "thay_sua_chua", "quan_ly_qua_han"
  ];

  for (const cn of chucNangs) {
    await prisma.chucNang.upsert({
      where: { maChucNang: cn },
      update: {},
      create: { maChucNang: cn, tenChucNang: cn, nhom: "Hệ thống" }
    });
  }

  // 4. PhanQuyen
  await prisma.phanQuyen.deleteMany({ where: { vaiTroId: ketoanRole.id } });

  for (const cn of chucNangs) {
    const chucNang = await prisma.chucNang.findUnique({ where: { maChucNang: cn } });
    if (chucNang) {
      await prisma.phanQuyen.create({
        data: {
          vaiTroId: ketoanRole.id,
          chucNangId: chucNang.id,
          xem: true,
          them: false,
          sua: false,
          xoa: false,
        }
      });
    }
  }
  console.log("Da seed Phan Quyen (Ke toan chi duoc XEM)");
  
  const additionalFeatures = [
    { maChucNang: 'tam_ung', tenChucNang: 'Tạm ứng', nhom: 'Ke Toan - Lai Xe' },
    { maChucNang: 'cong_no', tenChucNang: 'Công nợ', nhom: 'Ke Toan - Lai Xe' },
    { maChucNang: 'thu_chi_lai_xe', tenChucNang: 'Thu chi lái xe', nhom: 'Ke Toan - Lai Xe' },
    { maChucNang: 'luong_lai_xe', tenChucNang: 'Lương lái xe', nhom: 'Ke Toan - Lai Xe' }
  ];

  for (const f of additionalFeatures) {
    const exists = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (!exists) {
      await prisma.chucNang.create({ data: f });
    }
  }

  // Grant all permissions for additional features to admin role (id: 1)
  for (const f of additionalFeatures) {
    const chucNang = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (chucNang) {
      const exists = await prisma.phanQuyen.findFirst({
        where: { vaiTroId: 1, chucNangId: chucNang.id }
      });
      if (!exists) {
        await prisma.phanQuyen.create({
          data: {
            vaiTroId: 1, // Admin
            chucNangId: chucNang.id,
            xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true
          }
        });
      }
    }
  }

  
  const reportFeatures = [
    { maChucNang: 'bao_cao_doanh_thu', tenChucNang: 'Báo cáo doanh thu', nhom: 'Bao Cao' },
    { maChucNang: 'bao_cao_sua_chua', tenChucNang: 'Báo cáo sửa chữa', nhom: 'Bao Cao' },
    { maChucNang: 'bao_cao_cong_no', tenChucNang: 'Báo cáo công nợ', nhom: 'Bao Cao' },
    { maChucNang: 'bao_cao_luong', tenChucNang: 'Báo cáo lương', nhom: 'Bao Cao' }
  ];

  for (const f of reportFeatures) {
    const exists = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (!exists) {
      await prisma.chucNang.create({ data: f });
    }
  }

  // Grant permissions for reports to admin role (id: 1)
  for (const f of reportFeatures) {
    const chucNang = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (chucNang) {
      const exists = await prisma.phanQuyen.findFirst({
        where: { vaiTroId: 1, chucNangId: chucNang.id }
      });
      if (!exists) {
        await prisma.phanQuyen.create({
          data: {
            vaiTroId: 1, // Admin
            chucNangId: chucNang.id,
            xem: true, 
            them: false, 
            sua: false, 
            xoa: false, 
            inAn: false, 
            xuatDuLieu: true, 
            toanQuyen: false
          }
        });
      }
    }
  }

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
