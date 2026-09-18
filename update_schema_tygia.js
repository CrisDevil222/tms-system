
const fs = require("fs");
const path = "C:/project2/prisma/schema.prisma";
let content = fs.readFileSync(path, "utf-8");

content = content.replace(
  "model TyGiaTienTe {\r\n  id          Int       @id @default(autoincrement())\r\n  loaiTienTe  String\r\n  tyGia       Float",
  "model TyGiaTienTe {\r\n  id          Int       @id @default(autoincrement())\r\n  loaiTienTe  String\r\n  tyGia       Float\r\n  donViQuyDoi String    @default(\"VND\")"
);
content = content.replace(
  "model TyGiaTienTe {\n  id          Int       @id @default(autoincrement())\n  loaiTienTe  String\n  tyGia       Float",
  "model TyGiaTienTe {\n  id          Int       @id @default(autoincrement())\n  loaiTienTe  String\n  tyGia       Float\n  donViQuyDoi String    @default(\"VND\")"
);

fs.writeFileSync(path, content, "utf-8");

