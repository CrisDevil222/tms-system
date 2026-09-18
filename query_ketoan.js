
const { PrismaClient } = require("./node_modules/@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const ketoanRole = await prisma.vaiTro.findFirst({ where: { tenVaiTro: { contains: "Kế toán" } } });
  if (!ketoanRole) {
    console.log("Không tìm thấy vai trò Kế toán");
    return;
  }
  const pq = await prisma.phanQuyen.findMany({ 
    where: { vaiTroId: ketoanRole.id }, 
    include: { chucNang: true } 
  });
  console.log("Quyền của Kế toán:");
  pq.forEach(p => {
    console.log("- " + p.chucNang.tenChucNang + " (" + p.chucNang.maChucNang + "): Xem=" + p.xem + ", Thêm=" + p.them + ", Sửa=" + p.sua + ", Xóa=" + p.xoa + ", In=" + p.inAn + ", Xuất=" + p.xuatDuLieu);
  });
}
main().finally(() => prisma.$disconnect());

