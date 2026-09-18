const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const chucNangs = [
    { maChucNang: "vat_tu_phu_tung", tenChucNang: "Vật tư & Phụ tùng", nhom: "Sửa chữa", thuTu: 1 },
    { maChucNang: "xuat_kho", tenChucNang: "Xuất kho", nhom: "Sửa chữa", thuTu: 2 },
    { maChucNang: "thay_sua_chua", tenChucNang: "Thay thế sửa chữa", nhom: "Sửa chữa", thuTu: 3 },
    { maChucNang: "quan_ly_qua_han", tenChucNang: "Quản lý quá hạn", nhom: "Sửa chữa", thuTu: 4 }
  ];

  for (const cn of chucNangs) {
    const upsertedCn = await prisma.chucNang.upsert({
      where: { maChucNang: cn.maChucNang },
      update: cn,
      create: cn,
    });

    const adminRole = await prisma.vaiTro.findUnique({ where: { tenVaiTro: "Admin" } });
    if (adminRole) {
      await prisma.phanQuyen.upsert({
        where: { vaiTroId_chucNangId: { vaiTroId: adminRole.id, chucNangId: upsertedCn.id } },
        update: { xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true },
        create: {
          vaiTroId: adminRole.id,
          chucNangId: upsertedCn.id,
          xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true
        }
      });
    }
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
