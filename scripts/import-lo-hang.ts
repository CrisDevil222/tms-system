import { PrismaClient } from '@prisma/client';
import * as xlsx from 'xlsx';
import * as fs from 'fs';

const prisma = new PrismaClient();

function parseDateCell(val: any): Date | null {
  if (!val) return null;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    const adjusted = new Date(val.getTime() + 30000);
    const dateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(adjusted);
    return new Date(`${dateStr}T00:00:00.000Z`);
  }
  if (typeof val === 'number') {
    const d = new Date((val - (25567 + 2)) * 86400 * 1000 + 30000);
    if (isNaN(d.getTime())) return null;
    const dateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(d);
    return new Date(`${dateStr}T00:00:00.000Z`);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const dateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(d);
      return new Date(`${dateStr}T00:00:00.000Z`);
    }
  }
  return null;
}

async function importLoHang(filePath: string) {
  const startTime = Date.now();
  console.log('=== BẮT ĐẦU IMPORT LÔ HÀNG (BATCH UPSERT) ===');
  console.log('Đang đọc file: ' + filePath);
  if (!fs.existsSync(filePath)) {
    console.error('File không tồn tại!');
    process.exit(1);
  }

  // 1. Đồng bộ sequence ID của Postgres để tránh lỗi Unique constraint trên id
  try {
    await prisma.$executeRawUnsafe(
      `SELECT setval('"LoHang_id_seq"', COALESCE((SELECT MAX(id) FROM "LoHang"), 1), true);`
    );
    console.log('[1/4] Đã đồng bộ sequence LoHang_id_seq.');
  } catch (err: any) {
    console.warn('[1/4] Cảnh báo đồng bộ sequence:', err.message);
  }

  // 2. Pre-load cache danh mục để không truy vấn DB lặp lại
  console.log('[2/4] Đang nạp danh mục vào bộ nhớ...');
  const khachHangList = await prisma.khachHang.findMany();
  const khachHangMap = new Map<string, any>(khachHangList.map((k) => [k.tenKhachHang.toLowerCase().trim(), k]));

  const hangTauList = await prisma.hangTau.findMany();
  const hangTauMap = new Map<string, any>(hangTauList.map((h) => [h.tenHangTau.toLowerCase().trim(), h]));

  const cangDepotList = await prisma.cangDepot.findMany();
  const cangDepotMap = new Map<string, any>(cangDepotList.map((c) => [c.tenCang.toLowerCase().trim(), c]));

  // 3. Đọc và parse dữ liệu Excel trong bộ nhớ
  console.log('[3/4] Đang phân tích dữ liệu Excel...');
  const workbook = xlsx.readFile(filePath, { cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rows: any[] = xlsx.utils.sheet_to_json(sheet, { header: 'A', defval: null });
  console.log(`Tổng số dòng trong sheet Excel: ${rows.length}`);

  let skipCount = 0;
  let currentPlanDate: Date | null = null;
  const parsedLoHangList: any[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    const parsedCDate = parseDateCell(row['C']);
    if (parsedCDate) {
      currentPlanDate = parsedCDate;
    }

    const khachHangText = row['D'];
    if (!khachHangText || typeof khachHangText !== 'string') {
      skipCount++;
      continue;
    }

    const trimmedKH = khachHangText.trim();
    const upperKH = trimmedKH.toUpperCase();

    if (
      !trimmedKH ||
      upperKH === 'TÊN KHÁCH HÀNG' ||
      upperKH === 'KHÁCH HÀNG' ||
      upperKH === 'FORM' ||
      upperKH === 'HÀNG CHỈ ĐỊNH' ||
      upperKH === 'HÀNG CHUYỂN KHO KO LÀM THỦ TỤC' ||
      upperKH.includes('FCL') ||
      upperKH.includes('LCL')
    ) {
      skipCount++;
      continue;
    }

    const gioHenLay = row['B'] ? String(row['B']).trim() : null;
    const ngayKeoVe = parsedCDate || currentPlanDate;
    const ngayDongTraHang = ngayKeoVe;

    const tenKhachHang = trimmedKH;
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

    // Cache lookup Khách hàng
    const khKey = tenKhachHang.toLowerCase();
    let khachHang = khachHangMap.get(khKey);
    if (!khachHang) {
      khachHang = await prisma.khachHang.create({
        data: {
          maKhachHang: 'KH' + Date.now() + Math.floor(Math.random() * 1000),
          tenKhachHang
        }
      });
      khachHangMap.set(khKey, khachHang);
    }

    // Cache lookup Hãng tàu
    let hangTauId: number | null = null;
    if (tenHangTau) {
      const htKey = tenHangTau.toLowerCase();
      let hangTau = hangTauMap.get(htKey);
      if (!hangTau) {
        hangTau = await prisma.hangTau.create({
          data: { tenHangTau, maHangTau: 'HT' + Date.now() }
        });
        hangTauMap.set(htKey, hangTau);
      }
      hangTauId = hangTau.id;
    }

    // Cache lookup Cảng nâng
    let cangNangId: number | null = null;
    if (tenCangNang) {
      const cnKey = tenCangNang.toLowerCase();
      let cangNang = cangDepotMap.get(cnKey);
      if (!cangNang) {
        cangNang = await prisma.cangDepot.create({
          data: { tenCang: tenCangNang }
        });
        cangDepotMap.set(cnKey, cangNang);
      }
      cangNangId = cangNang.id;
    }

    // Cache lookup Cảng hạ
    let cangHaId: number | null = null;
    if (tenCangHa) {
      const chKey = tenCangHa.toLowerCase();
      let cangHa = cangDepotMap.get(chKey);
      if (!cangHa) {
        cangHa = await prisma.cangDepot.create({
          data: { tenCang: tenCangHa }
        });
        cangDepotMap.set(chKey, cangHa);
      }
      cangHaId = cangHa.id;
    }

    // Mã lô ổn định theo số dòng cố định trong Excel
    const rowNum = i + 1;
    const maLo = 'LH_IMP_' + String(rowNum).padStart(5, '0');

    parsedLoHangList.push({
      maLo,
      gioHenLay,
      ngayKeoVe,
      ngayDongTraHang,
      maKhachHang: khachHang.maKhachHang,
      tenKhachHang: khachHang.tenKhachHang,
      tenHangHoa: hangLeTan,
      soLuongCont20: sl20,
      soLuongCont40: sl40,
      soLuongCont45: sl45,
      loaiHang,
      soToKhai,
      soBookBill,
      soChi,
      daiLy,
      hangTauId,
      cangNangId,
      cangHaId,
      diemDongTraHang: diaChiTraHang,
      ghiChu: soContainer ? 'Số Container: ' + soContainer : null
    });
  }

  console.log(`[3/4] Đã chuẩn bị xong ${parsedLoHangList.length} lô hàng hợp lệ (Bỏ qua ${skipCount} dòng tiêu đề/trống).`);

  // 4. Batch Upsert theo từng chunk 150 dòng vào PostgreSQL
  const CHUNK_SIZE = 150;
  const totalChunks = Math.ceil(parsedLoHangList.length / CHUNK_SIZE);
  console.log(`[4/4] Bắt đầu Batch Upsert ${parsedLoHangList.length} lô hàng chia làm ${totalChunks} chunks...`);

  let successCount = 0;
  let errorCount = 0;

  for (let c = 0; c < totalChunks; c++) {
    const chunkStart = c * CHUNK_SIZE;
    const chunk = parsedLoHangList.slice(chunkStart, chunkStart + CHUNK_SIZE);

    const valuePlaceholders: string[] = [];
    const params: any[] = [];
    let pIdx = 1;

    for (const r of chunk) {
      valuePlaceholders.push(
        `($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, NOW(), NOW())`
      );
      params.push(
        r.maLo,
        r.gioHenLay,
        r.ngayKeoVe,
        r.ngayDongTraHang,
        r.maKhachHang,
        r.tenKhachHang,
        r.tenHangHoa,
        r.soLuongCont20,
        r.soLuongCont40,
        r.soLuongCont45,
        r.loaiHang,
        r.soToKhai,
        r.soBookBill,
        r.soChi,
        r.daiLy,
        r.hangTauId,
        r.cangNangId,
        r.cangHaId,
        r.diemDongTraHang,
        r.ghiChu
      );
    }

    const query = `
      INSERT INTO "LoHang" (
        "maLo", "gioHenLay", "ngayKeoVe", "ngayDongTraHang",
        "maKhachHang", "tenKhachHang", "tenHangHoa",
        "soLuongCont20", "soLuongCont40", "soLuongCont45",
        "loaiHang", "soToKhai", "soBookBill", "soChi", "daiLy",
        "hangTauId", "cangNangId", "cangHaId",
        "diemDongTraHang", "ghiChu",
        "createdAt", "updatedAt"
      )
      VALUES ${valuePlaceholders.join(', ')}
      ON CONFLICT ("maLo") DO UPDATE SET
        "gioHenLay" = EXCLUDED."gioHenLay",
        "ngayKeoVe" = EXCLUDED."ngayKeoVe",
        "ngayDongTraHang" = EXCLUDED."ngayDongTraHang",
        "maKhachHang" = EXCLUDED."maKhachHang",
        "tenKhachHang" = EXCLUDED."tenKhachHang",
        "tenHangHoa" = EXCLUDED."tenHangHoa",
        "soLuongCont20" = EXCLUDED."soLuongCont20",
        "soLuongCont40" = EXCLUDED."soLuongCont40",
        "soLuongCont45" = EXCLUDED."soLuongCont45",
        "loaiHang" = EXCLUDED."loaiHang",
        "soToKhai" = EXCLUDED."soToKhai",
        "soBookBill" = EXCLUDED."soBookBill",
        "soChi" = EXCLUDED."soChi",
        "daiLy" = EXCLUDED."daiLy",
        "hangTauId" = EXCLUDED."hangTauId",
        "cangNangId" = EXCLUDED."cangNangId",
        "cangHaId" = EXCLUDED."cangHaId",
        "diemDongTraHang" = EXCLUDED."diemDongTraHang",
        "ghiChu" = EXCLUDED."ghiChu",
        "updatedAt" = NOW();
    `;

    try {
      await prisma.$executeRawUnsafe(query, ...params);
      successCount += chunk.length;
      console.log(
        `-> [Chunk ${c + 1}/${totalChunks}] Thành công: đã upsert ${successCount}/${parsedLoHangList.length} lô hàng.`
      );
    } catch (err: any) {
      console.error(`-> [Chunk ${c + 1}/${totalChunks}] Lỗi khi upsert chunk:`, err.message || err);
      errorCount += chunk.length;
    }
  }

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log('\n=== KẾT QUẢ IMPORT HOÀN TẤT ===');
  console.log(`Thời gian thực hiện: ${durationSec} giây`);
  console.log(`Thành công (Upsert): ${successCount}`);
  console.log(`Bỏ qua (Tiêu đề/Trống): ${skipCount}`);
  console.log(`Lỗi: ${errorCount}`);
}

const filePath = process.argv[2];
if (!filePath) {
  console.error('Vui lòng cung cấp đường dẫn file Excel.');
  process.exit(1);
}

importLoHang(filePath)
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
