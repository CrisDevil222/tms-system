import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log("Bắt đầu seed dữ liệu...");

  let adminRole = await prisma.vaiTro.findFirst({ where: { tenVaiTro: "Quản trị viên (Admin)" } });
  if (!adminRole) {
    adminRole = await prisma.vaiTro.create({ data: { tenVaiTro: "Quản trị viên (Admin)", laHeThong: true } });
  }

  let ketoanRole = await prisma.vaiTro.findFirst({ where: { tenVaiTro: "Kế toán" } });
  if (!ketoanRole) {
    ketoanRole = await prisma.vaiTro.create({ data: { tenVaiTro: "Kế toán", laHeThong: false } });
  }
  console.log("Đã tạo Vai trò");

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
  console.log("Đã tạo Users: admin@demo.com, ketoan@demo.com");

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
  
  const additionalFeatures = [
    { maChucNang: 'tam_ung', tenChucNang: 'Tạm ứng', nhom: 'Kế Toán - Lái Xe' },
    { maChucNang: 'cong_no', tenChucNang: 'Công nợ', nhom: 'Kế Toán - Lái Xe' },
    { maChucNang: 'thu_chi_lai_xe', tenChucNang: 'Thu chi lái xe', nhom: 'Kế Toán - Lái Xe' },
    { maChucNang: 'luong_lai_xe', tenChucNang: 'Lương lái xe', nhom: 'Kế Toán - Lái Xe' }
  ];

  for (const f of additionalFeatures) {
    const exists = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (!exists) {
      await prisma.chucNang.create({ data: f });
    }
  }

  for (const f of additionalFeatures) {
    const chucNang = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (chucNang) {
      const exists = await prisma.phanQuyen.findFirst({
        where: { vaiTroId: 1, chucNangId: chucNang.id }
      });
      if (!exists) {
        await prisma.phanQuyen.create({
          data: {
            vaiTroId: 1,
            chucNangId: chucNang.id,
            xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true
          }
        });
      }
    }
  }

  const reportFeatures = [
    { maChucNang: 'bao_cao_doanh_thu', tenChucNang: 'Báo cáo doanh thu', nhom: 'Báo Cáo' },
    { maChucNang: 'bao_cao_sua_chua', tenChucNang: 'Báo cáo sửa chữa', nhom: 'Báo Cáo' },
    { maChucNang: 'bao_cao_cong_no', tenChucNang: 'Báo cáo công nợ', nhom: 'Báo Cáo' },
    { maChucNang: 'bao_cao_luong', tenChucNang: 'Báo cáo lương', nhom: 'Báo Cáo' }
  ];

  for (const f of reportFeatures) {
    const exists = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (!exists) {
      await prisma.chucNang.create({ data: f });
    }
  }

  for (const f of reportFeatures) {
    const chucNang = await prisma.chucNang.findUnique({ where: { maChucNang: f.maChucNang } });
    if (chucNang) {
      const exists = await prisma.phanQuyen.findFirst({
        where: { vaiTroId: 1, chucNangId: chucNang.id }
      });
      if (!exists) {
        await prisma.phanQuyen.create({
          data: {
            vaiTroId: 1,
            chucNangId: chucNang.id,
            xem: true, them: false, sua: false, xoa: false, inAn: false, xuatDuLieu: true, toanQuyen: false
          }
        });
      }
    }
  }
  
  // --- UPSERT SEED DATA ---
  const seedDataPath = path.join(process.cwd(), 'prisma', 'seed-data.json');
  if (fs.existsSync(seedDataPath)) {
    console.log("Đã tìm thấy seed-data.json, bắt đầu import dữ liệu...");
    const data = JSON.parse(fs.readFileSync(seedDataPath, 'utf8'));
    
    if (data.khachHang) {
      for (const item of data.khachHang) {
        await prisma.khachHang.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.xe) {
      for (const item of data.xe) {
        await prisma.xe.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.roMooc) {
      for (const item of data.roMooc) {
        await prisma.roMooc.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.taiXe) {
      for (const item of data.taiXe) {
        await prisma.taiXe.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.cangDepot) {
      for (const item of data.cangDepot) {
        await prisma.cangDepot.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.tuyenDuong) {
      for (const item of data.tuyenDuong) {
        await prisma.tuyenDuong.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.hangTau) {
      for (const item of data.hangTau) {
        await prisma.hangTau.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.hangHoa) {
      for (const item of data.hangHoa) {
        await prisma.hangHoa.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    if (data.loHang) {
      for (const item of data.loHang) {
        await prisma.loHang.upsert({ where: { id: item.id }, update: item, create: item });
      }
    }
    console.log("Import seed-data.json hoàn tất!");
  }

  console.log("Seed hoàn tất!");
}

main().then(async () => { await prisma.$disconnect(); }).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
