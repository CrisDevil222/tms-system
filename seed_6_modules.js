
const { PrismaClient } = require("./node_modules/@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const adminRole = await prisma.vaiTro.findFirst({ where: { tenVaiTro: { contains: "Admin" } } });
  
  const modules = [
    { ten: "Hàng hóa", ma: "hang_hoa" },
    { ten: "Giá cước vỏ cont", ma: "gia_cuoc_vo_cont" },
    { ten: "Tỷ giá tiền tệ", ma: "ty_gia_tien_te" },
    { ten: "Định mức dầu", ma: "dinh_muc_dau" },
    { ten: "Giá dầu", ma: "gia_dau" },
    { ten: "Dầu cấp xe", ma: "dau_cap_xe" }
  ];

  for (const m of modules) {
    let cn = await prisma.chucNang.findUnique({ where: { maChucNang: m.ma } });
    if (!cn) {
      cn = await prisma.chucNang.create({ data: { tenChucNang: m.ten, maChucNang: m.ma } });
      console.log("Created chuc nang", m.ma);
    }
    
    if (adminRole) {
      await prisma.phanQuyen.upsert({
        where: {
          vaiTroId_chucNangId: {
            vaiTroId: adminRole.id,
            chucNangId: cn.id
          }
        },
        update: { xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true },
        create: { vaiTroId: adminRole.id, chucNangId: cn.id, xem: true, them: true, sua: true, xoa: true, inAn: true, xuatDuLieu: true, toanQuyen: true }
      });
    }
  }
}
main().then(() => { console.log("Done"); prisma.$disconnect(); });

