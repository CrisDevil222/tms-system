const fs = require('fs');

const content = [
  "import { PrismaClient } from '@prisma/client';",
  "import * as fs from 'fs';",
  "import * as path from 'path';",
  "",
  "const prisma = new PrismaClient();",
  "",
  "async function exportData() {",
  "  console.log('Đang lấy dữ liệu...');",
  "  const data = {",
  "    khachHang: await prisma.khachHang.findMany(),",
  "    xe: await prisma.xe.findMany(),",
  "    roMooc: await prisma.roMooc.findMany(),",
  "    taiXe: await prisma.taiXe.findMany(),",
  "    cangDepot: await prisma.cangDepot.findMany(),",
  "    tuyenDuong: await prisma.tuyenDuong.findMany(),",
  "    hangTau: await prisma.hangTau.findMany(),",
  "    hangHoa: await prisma.hangHoa.findMany(),",
  "    loHang: await prisma.loHang.findMany(),",
  "  };",
  "",
  "  const filePath = path.join(process.cwd(), 'prisma', 'seed-data.json');",
  "  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');",
  "  console.log('Đã export xong toàn bộ dữ liệu ra prisma/seed-data.json');",
  "}",
  "",
  "exportData().then(() => prisma.$disconnect()).catch(e => { console.error(e); prisma.$disconnect(); process.exit(1); });"
].join('\n');

fs.writeFileSync('scripts/export-seed-data.ts', content, 'utf8');
