const fs = require('fs');
let code = fs.readFileSync('C:/project2/prisma/schema.prisma', 'utf-8');

// Thêm các models mới vào cuối file
code += `

model VatTuPhuTung {
  id            Int       @id @default(autoincrement())
  loaiKho       String?   // "Vật tư, thiết bị" | "Lốp"...
  loaiVatTu     String?
  maVatTu       String    @unique
  tenVatTu      String
  donViTinh     String?
  nhaCungCap    String?
  xuatXu        String?
  soLuongTon    Int       @default(0)
  ghiChu        String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime?
  xuatKho       XuatKho[]
}

model XuatKho {
  id            Int           @id @default(autoincrement())
  vatTuId       Int
  vatTu         VatTuPhuTung  @relation(fields: [vatTuId], references: [id])
  ngayXuat      DateTime
  soLuong       Int
  xeId          Int?
  xe            Xe?           @relation(fields: [xeId], references: [id])
  nguoiNhan     String?
  lyDoXuat      String?
  ghiChu        String?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  deletedAt     DateTime?
}

model ThaySuaChua {
  id            Int       @id @default(autoincrement())
  thangPhatSinh String    // "MM-YYYY" ví dụ "04-2026"
  soPhieu       String    @unique
  ngaySua       DateTime
  ngayThanhToan DateTime?
  xeId          Int?
  xe            Xe?       @relation(fields: [xeId], references: [id])
  romoocId      Int?
  romooc        RoMooc?   @relation(fields: [romoocId], references: [id])
  loaiSuaChua   String?   // "thay dầu", "sửa lốp"...
  noiSuaChua    String?
  tenHangMuc    String
  soLuong       Int       @default(1)
  donGia        Float     @default(0)
  thanhTien     Float     @default(0)
  ghiChu        String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime?
}
`;

// Cập nhật model Xe
code = code.replace(
  `dauCapXe   DauCapXe[]`,
  `dauCapXe   DauCapXe[]\n  xuatKho    XuatKho[]\n  thaySuaChua ThaySuaChua[]`
);

// Cập nhật model RoMooc
code = code.replace(
  `deletedAt    DateTime?`,
  `deletedAt    DateTime?\n  thaySuaChua  ThaySuaChua[]`
);

fs.writeFileSync('C:/project2/prisma/schema.prisma', code, 'utf-8');
