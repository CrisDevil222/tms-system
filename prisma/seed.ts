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

  const rawAdminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!rawAdminPassword) {
    throw new Error(
      "Thiếu biến môi trường SEED_ADMIN_PASSWORD. Hãy đặt SEED_ADMIN_PASSWORD trong .env trước khi chạy seed (không lưu mật khẩu cứng trong repo)."
    );
  }
  const adminPassword = await bcrypt.hash(rawAdminPassword, 10);
  const existingAdminHungLien = await prisma.user.findUnique({ where: { email: "admin@hunglien.com.vn" } });
  const existingAdminLegacy = !existingAdminHungLien
    ? await prisma.user.findFirst({
        where: { email: { in: ["admin@vthl.com", "admin@demo.com"] } },
      })
    : null;

  if (existingAdminLegacy) {
    await prisma.user.update({
      where: { id: existingAdminLegacy.id },
      data: {
        email: "admin@hunglien.com.vn",
        matKhauHash: adminPassword,
        vaiTroId: adminRole.id,
        hoTen: "Admin User",
        vaiTro: "admin",
      },
    });
  } else {
    await prisma.user.upsert({
      where: { email: "admin@hunglien.com.vn" },
      update: { matKhauHash: adminPassword, vaiTroId: adminRole.id, hoTen: "Admin User", vaiTro: "admin" },
      create: {
        hoTen: "Admin User",
        email: "admin@hunglien.com.vn",
        matKhauHash: adminPassword,
        vaiTroId: adminRole.id,
        vaiTro: "admin",
      },
    });
  }
  console.log("Đã tạo User hệ thống: admin@hunglien.com.vn");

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

  const specialFeature = {
    maChucNang: 'lo_hang_khong_gioi_han_ngay',
    tenChucNang: 'Xem lô hàng không giới hạn ngày (vượt D-10 → D+7)',
    nhom: 'Quyền Đặc Biệt',
  };

  const specialChucNang = await prisma.chucNang.upsert({
    where: { maChucNang: specialFeature.maChucNang },
    update: { tenChucNang: specialFeature.tenChucNang, nhom: specialFeature.nhom },
    create: specialFeature,
  });

  await prisma.phanQuyen.upsert({
    where: { vaiTroId_chucNangId: { vaiTroId: adminRole.id, chucNangId: specialChucNang.id } },
    update: {},
    create: {
      vaiTroId: adminRole.id,
      chucNangId: specialChucNang.id,
      xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true,
    },
  });
  
  
  // --- UPSERT SEED DATA (OPTIMIZED FOR CLOUD) ---
  const seedDataPath = path.join(process.cwd(), 'prisma', 'seed-data.json');
  if (fs.existsSync(seedDataPath)) {
    console.log("Đã tìm thấy seed-data.json, bắt đầu import dữ liệu...");
    const data = JSON.parse(fs.readFileSync(seedDataPath, 'utf8'));

    async function chunkedUpsert(modelName, items, chunkSize = 100) {
      if (!items || items.length === 0) return;
      console.log("Importing " + items.length + " " + modelName + "s...");
      for (let i = 0; i < items.length; i += chunkSize) {
        const chunk = items.slice(i, i + chunkSize);
        await Promise.all(
          chunk.map(item => prisma[modelName].upsert({ where: { id: item.id }, update: item, create: item }))
        );
        console.log("  - Xong " + Math.min(i + chunkSize, items.length) + "/" + items.length);
      }
    }
    
    await chunkedUpsert('khachHang', data.khachHang);
    await chunkedUpsert('xe', data.xe);
    await chunkedUpsert('roMooc', data.roMooc);
    await chunkedUpsert('taiXe', data.taiXe);
    await chunkedUpsert('cangDepot', data.cangDepot);
    await chunkedUpsert('tuyenDuong', data.tuyenDuong);
    await chunkedUpsert('hangTau', data.hangTau);
    await chunkedUpsert('hangHoa', data.hangHoa);
    await chunkedUpsert('loHang', data.loHang, 50); // loHang has more fields, chunk smaller
    
    console.log("Import seed-data.json hoàn tất!");
  }
console.log("Seed hoàn tất!");
}

main().then(async () => { await prisma.$disconnect(); }).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
