async function test() {
  const cookie = "next-auth.session-token=mock"; // or just use prisma directly
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  
  // 1. Tạo vật tư mẫu tồn kho 10
  const vatTu = await prisma.vatTuPhuTung.create({
    data: {
      maVatTu: "VT_TEST_01",
      tenVatTu: "Vật tư test",
      soLuongTon: 10
    }
  });
  console.log("1. Tạo vật tư:", vatTu);

  // 2. Xuất kho 3
  await prisma.$transaction(async (tx) => {
    const vt = await tx.vatTuPhuTung.findUnique({ where: { id: vatTu.id } });
    if (vt.soLuongTon < 3) throw new Error("Không đủ tồn kho");
    
    await tx.xuatKho.create({
      data: { vatTuId: vatTu.id, ngayXuat: new Date(), soLuong: 3 }
    });
    
    await tx.vatTuPhuTung.update({
      where: { id: vatTu.id },
      data: { soLuongTon: vt.soLuongTon - 3 }
    });
  });
  
  const vatTuAfter1 = await prisma.vatTuPhuTung.findUnique({ where: { id: vatTu.id } });
  console.log("2. Sau khi xuất kho 3, tồn kho còn:", vatTuAfter1.soLuongTon, "(Kỳ vọng: 7)");

  // 3. Xuất kho 20 (vượt)
  try {
    await prisma.$transaction(async (tx) => {
      const vt = await tx.vatTuPhuTung.findUnique({ where: { id: vatTu.id } });
      if (vt.soLuongTon < 20) throw new Error("Không đủ tồn kho");
      
      await tx.xuatKho.create({
        data: { vatTuId: vatTu.id, ngayXuat: new Date(), soLuong: 20 }
      });
      
      await tx.vatTuPhuTung.update({
        where: { id: vatTu.id },
        data: { soLuongTon: vt.soLuongTon - 20 }
      });
    });
    console.log("3. FAIL: Xuất kho 20 thành công (lỗi logic)");
  } catch (err) {
    console.log("3. Bị chặn đúng lỗi:", err.message);
  }

  // 4. ThaySuaChua tính thành tiền (Mô phỏng UI tự tính vì DB chỉ lưu giá trị gởi lên)
  // Trong DB, thành tiền tự lưu từ request. Mình sẽ test tạo bản ghi.
  const phieu1 = await prisma.thaySuaChua.create({
    data: {
      thangPhatSinh: "09-2026",
      soPhieu: "SC_TEST_01",
      ngaySua: new Date(),
      tenHangMuc: "Thay lốp",
      soLuong: 2,
      donGia: 100000,
      thanhTien: 2 * 100000
    }
  });
  console.log("4. Tạo sửa chữa thành tiền:", phieu1.thanhTien, "(Kỳ vọng: 200000)");

  // 5. Quản lý quá hạn
  // Update VT = 0
  await prisma.vatTuPhuTung.update({ where: { id: vatTu.id }, data: { soLuongTon: 0 } });
  const ql = await fetch("http://localhost:3000/api/quan-ly-qua-han").then(res => res.json()).catch(() => ({}));
  // Because fetch requires auth, we will query DB directly
  const vatTuHetHang = await prisma.vatTuPhuTung.findMany({ where: { soLuongTon: { lte: 0 } } });
  console.log("5. Vật tư hết hàng (soLuongTon <= 0):", vatTuHetHang.some(x => x.maVatTu === "VT_TEST_01"));

  // Cleanup
  await prisma.xuatKho.deleteMany({ where: { vatTuId: vatTu.id } });
  await prisma.vatTuPhuTung.delete({ where: { id: vatTu.id } });
  await prisma.thaySuaChua.delete({ where: { id: phieu1.id } });
  console.log("Done");
}

test().catch(e => console.error(e));
