const fs = require('fs');
const content = \import { PrismaClient } from '@prisma/client';
import * as xlsx from 'xlsx';
import * as fs from 'fs';

const prisma = new PrismaClient();

async function importLoHang(filePath) {
  console.log('Đang đọc file: ' + filePath);
  if (!fs.existsSync(filePath)) {
    console.error('File không tồn tại!');
    process.exit(1);
  }

  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  
  const rows = xlsx.utils.sheet_to_json(sheet, { header: "A", defval: null });
  
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    const khachHangText = row['D'];
    if (!khachHangText || typeof khachHangText !== 'string' || khachHangText.includes('FCL') || khachHangText.includes('LCL') || khachHangText.trim() === '' || khachHangText === 'Tên khách hàng' || khachHangText === 'Khách hàng') {
      skipCount++;
      continue;
    }

    try {
      const gioHenLay = row['B'] ? String(row['B']) : null;
      let ngayDongTraHang = null;
      if (row['C']) {
        if (typeof row['C'] === 'number') {
          ngayDongTraHang = new Date((row['C'] - (25567 + 2)) * 86400 * 1000);
        } else {
          ngayDongTraHang = new Date(row['C']);
        }
      }

      const tenKhachHang = String(khachHangText).trim();
      const hangLeTan = row['E'] ? String(row['E']) : 'Hàng hóa chung';
      const sl20 = parseInt(row['F']) || 0;
      const sl40 = parseInt(row['G']) || 0;
      const sl45 = parseInt(row['H']) || 0;
      const loaiHang = row['I'] ? String(row['I']) : null;
      const soToKhai = row['J'] ? String(row['J']) : null;
      const soBookBill = row['K'] ? String(row['K']) : null;
      const soContainer = row['L'] ? String(row['L']) : null;
      const soChi = row['M'] ? String(row['M']) : null;
      const tenHangTau = row['N'] ? String(row['N']).trim() : null;
      const daiLy = row['O'] ? String(row['O']) : null;
      const tenCangNang = row['P'] ? String(row['P']).trim() : null;
      const diaChiTraHang = row['Q'] ? String(row['Q']) : null;
      const tenCangHa = row['R'] ? String(row['R']).trim() : null;

      let khachHang = await prisma.khachHang.findFirst({ where: { tenKhachHang } });
      if (!khachHang) {
        khachHang = await prisma.khachHang.create({
          data: {
            maKhachHang: 'KH' + Date.now() + Math.floor(Math.random() * 1000),
            tenKhachHang
          }
        });
      }

      let hangTauId = null;
      if (tenHangTau) {
        let hangTau = await prisma.hangTau.findFirst({ where: { tenHangTau } });
        if (!hangTau) {
          hangTau = await prisma.hangTau.create({
            data: { tenHangTau, maHangTau: 'HT' + Date.now() }
          });
        }
        hangTauId = hangTau.id;
      }

      let cangNangId = null;
      if (tenCangNang) {
        let cangNang = await prisma.cangDepot.findFirst({ where: { tenCang: tenCangNang } });
        if (!cangNang) {
          cangNang = await prisma.cangDepot.create({
            data: { tenCang: tenCangNang }
          });
        }
        cangNangId = cangNang.id;
      }

      let cangHaId = null;
      if (tenCangHa) {
        let cangHa = await prisma.cangDepot.findFirst({ where: { tenCang: tenCangHa } });
        if (!cangHa) {
          cangHa = await prisma.cangDepot.create({
            data: { tenCang: tenCangHa }
          });
        }
        cangHaId = cangHa.id;
      }

      await prisma.loHang.create({
        data: {
          maLo: 'LO' + Date.now() + i + Math.floor(Math.random() * 1000),
          gioHenLay,
          ngayDongTraHang: ngayDongTraHang && !isNaN(ngayDongTraHang.getTime()) ? ngayDongTraHang : null,
          maKhachHang: khachHang.maKhachHang,
          tenKhachHang: khachHang.tenKhachHang,
          tenHangHoa: hangLeTan,
          soLuongCont20: sl20,
          soLuongCont40: sl40,
          soLuongCont45: sl45,
          loaiHang: loaiHang,
          soToKhai: soToKhai,
          soBookBill: soBookBill,
          soChi: soChi,
          daiLy: daiLy,
          hangTauId,
          cangNangId,
          cangHaId,
          diemDongTraHang: diaChiTraHang,
          ghiChu: soContainer ? 'Số Container: ' + soContainer : null
        }
      });
      successCount++;
    } catch (e) {
      console.error('Lỗi ở dòng ' + (i + 1) + ':', e);
      errorCount++;
    }
  }

  console.log('=== KẾT QUẢ IMPORT ===');
  console.log('Thành công: ' + successCount);
  console.log('Bỏ qua: ' + skipCount);
  console.log('Lỗi: ' + errorCount);
}

const filePath = process.argv[2];
if (!filePath) {
  console.error("Vui lòng cung cấp đường dẫn file Excel.");
  process.exit(1);
}

importLoHang(filePath).then(() => prisma.\$disconnect()).catch((e) => { console.error(e); prisma.\$disconnect(); process.exit(1); });
\;
fs.writeFileSync('scripts/import-lo-hang.ts', content, 'utf8');
