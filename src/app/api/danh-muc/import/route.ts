import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkPermission } from "@/lib/checkPermission";
import { CATALOG_IMPORT_CONFIG, CatalogEntityKey } from "@/lib/catalogImportConfig";

function normalizeCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

function parseOptionalDate(val: unknown): Date | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number" && Number.isFinite(val)) {
    // Excel serial date
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = String(val).trim();
  if (!s || s === "-") return null;
  // Support dd/mm/yyyy or yyyy-mm-dd
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const d = new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseOptionalFloat(val: unknown): number | null {
  const s = normalizeCell(val).replace(/,/g, "");
  if (!s || s === "-") return null;
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

function parseOptionalInt(val: unknown): number | null {
  const s = normalizeCell(val).replace(/,/g, "");
  if (!s || s === "-") return null;
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : null;
}

function mapXeStatus(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes("sửa") || low.includes("sua_chua")) return "sua_chua";
  if (low.includes("ngừng") || low.includes("ngung")) return "ngung_hoat_dong";
  return "hoat_dong";
}

function mapLoaiNhaXe(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes("thuê") || low.includes("thue") || low.includes("ngoài") || low.includes("ngoai")) {
    return "thue_ngoai";
  }
  return "noi_bo";
}

function mapTaiXeStatus(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes("nghỉ") || low.includes("nghi")) return "nghi_viec";
  return "dang_lam_viec";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const entity = body?.entity as CatalogEntityKey;
    const headers: unknown = body?.headers;
    const rows: unknown = body?.rows;

    const config = CATALOG_IMPORT_CONFIG[entity];
    if (!config) {
      return NextResponse.json({ error: "Danh mục không hợp lệ" }, { status: 400 });
    }

    if (config.maChucNang) {
      const hasPerm = await checkPermission(config.maChucNang, "them");
      if (!hasPerm) {
        return NextResponse.json({ error: "Bạn không có quyền thêm dữ liệu vào danh mục này" }, { status: 403 });
      }
    }

    if (!Array.isArray(headers) || !Array.isArray(rows)) {
      return NextResponse.json({ error: "Dữ liệu Excel không hợp lệ" }, { status: 400 });
    }

    const normHeader = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
    const actualHeaders = headers.map((h) => normalizeCell(h));
    const expected = config.headers;
    const headerMatches =
      actualHeaders.length === expected.length &&
      expected.every((col, idx) => normHeader(actualHeaders[idx] || "") === normHeader(col));

    if (!headerMatches) {
      return NextResponse.json(
        {
          error: `Thứ tự hoặc tên cột Excel không khớp với bảng trên web. Yêu cầu đúng thứ tự: ${expected.join(" | ")}`,
        },
        { status: 400 }
      );
    }

    let inserted = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let idx = 0; idx < rows.length; idx++) {
      const rawRow = rows[idx];
      if (!Array.isArray(rawRow)) {
        skipped++;
        continue;
      }
      const cells = expected.map((_, i) => rawRow[i]);
      if (cells.every((c) => normalizeCell(c) === "")) {
        continue;
      }

      try {
        if (entity === "khach-hang") {
          const tenVietTat = normalizeCell(cells[0]).toUpperCase();
          if (!tenVietTat || tenVietTat === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.khachHang.findUnique({ where: { maKhachHang: tenVietTat } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.khachHang.create({
            data: {
              maKhachHang: tenVietTat,
              tenKhachHang: tenVietTat,
              maSoThue: normalizeCell(cells[1]) || null,
              diaChi: normalizeCell(cells[2]) || null,
              diaChiGiaoHangChinh: normalizeCell(cells[3]) || null,
              soHopDongKinhTe: normalizeCell(cells[4]) || null,
              email: normalizeCell(cells[5]) || null,
            },
          });
          inserted++;
        } else if (entity === "xe") {
          const bienSoXe = normalizeCell(cells[2]).toUpperCase();
          if (!bienSoXe || bienSoXe === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.xe.findUnique({ where: { bienSoXe } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.xe.create({
            data: {
              loaiNhaXe: mapLoaiNhaXe(normalizeCell(cells[0])),
              loaiPhuongTien: normalizeCell(cells[1]) || null,
              bienSoXe,
              soKhung: normalizeCell(cells[3]) || null,
              soMay: normalizeCell(cells[4]) || null,
              nhanHieu: normalizeCell(cells[5]) || null,
              thoiHanDangKiem: parseOptionalDate(cells[6]),
              trongTai: parseOptionalFloat(cells[7]),
              namSanXuat: parseOptionalInt(cells[8]),
              trangThai: mapXeStatus(normalizeCell(cells[9])),
            },
          });
          inserted++;
        } else if (entity === "ro-mooc") {
          const bienSoRoMooc = normalizeCell(cells[1]).toUpperCase();
          if (!bienSoRoMooc || bienSoRoMooc === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.roMooc.findUnique({ where: { bienSoRoMooc } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.roMooc.create({
            data: {
              loaiPhuongTien: normalizeCell(cells[0]) || null,
              bienSoRoMooc,
              soKhung: normalizeCell(cells[2]) || null,
              nhanHieu: normalizeCell(cells[3]) || null,
              thoiHanDangKiem: parseOptionalDate(cells[4]),
              trongTai: parseOptionalFloat(cells[5]),
              trangThai: mapXeStatus(normalizeCell(cells[6])),
            },
          });
          inserted++;
        } else if (entity === "tai-xe") {
          const hoTen = normalizeCell(cells[0]);
          if (!hoTen || hoTen === "-") {
            skipped++;
            continue;
          }
          await prisma.taiXe.create({
            data: {
              hoTen,
              soCCCD: normalizeCell(cells[1]) || null,
              soGPLX: normalizeCell(cells[2]) || null,
              hangGPLX: normalizeCell(cells[3]) || null,
              ngayHetHanGPLX: parseOptionalDate(cells[4]),
              soDienThoai: normalizeCell(cells[5]) || null,
              trangThai: mapTaiXeStatus(normalizeCell(cells[6])),
              soHopDongLaoDong: normalizeCell(cells[7]) || null,
              ngayHetHanHopDong: parseOptionalDate(cells[8]),
              soBaoHiemXaHoi: normalizeCell(cells[9]) || null,
            },
          });
          inserted++;
        } else if (entity === "cang-depot") {
          const categoryNames = ["Cảng nâng", "Bãi nâng", "Cảng hạ", "Bãi hạ", "CFS"] as const;
          const existingCangs = await prisma.cangDepot.findMany({
            where: { deletedAt: null },
            select: { tenCang: true, loai: true },
          });
          const seenKeys = new Set(
            existingCangs.map(
              (c) => `${(c.loai || "").trim().toLocaleLowerCase("vi")}::${c.tenCang.trim().toLocaleLowerCase("vi")}`
            )
          );
          const toCreate: { tenCang: string; loai: string }[] = [];

          for (let rIdx = 0; rIdx < rows.length; rIdx++) {
            const rawRow = rows[rIdx];
            if (!Array.isArray(rawRow)) {
              skipped++;
              continue;
            }
            for (let colIdx = 0; colIdx < categoryNames.length; colIdx++) {
              const tenCang = normalizeCell(rawRow[colIdx]);
              if (!tenCang || tenCang === "-") continue;
              const loai = categoryNames[colIdx];
              const dedupKey = `${loai.toLocaleLowerCase("vi")}::${tenCang.toLocaleLowerCase("vi")}`;
              if (seenKeys.has(dedupKey)) {
                skipped++;
                continue;
              }
              seenKeys.add(dedupKey);
              toCreate.push({ tenCang, loai });
            }
          }

          if (toCreate.length > 0) {
            await prisma.cangDepot.createMany({ data: toCreate });
            inserted += toCreate.length;
          }
          break;
        } else if (entity === "tuyen-duong") {
          const tenTuyen = normalizeCell(cells[0]);
          if (!tenTuyen || tenTuyen === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.tuyenDuong.findFirst({ where: { tenTuyen, deletedAt: null } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.tuyenDuong.create({
            data: {
              tenTuyen,
              diemDi: normalizeCell(cells[1]) || null,
              diemDen: normalizeCell(cells[2]) || null,
              khoangCachKm: parseOptionalFloat(cells[3]),
            },
          });
          inserted++;
        } else if (entity === "hang-tau") {
          const tenHangTau = normalizeCell(cells[0]);
          if (!tenHangTau || tenHangTau === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.hangTau.findFirst({ where: { tenHangTau, deletedAt: null } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.hangTau.create({
            data: {
              tenHangTau,
              maHangTau: normalizeCell(cells[1]) || null,
              soDienThoai: normalizeCell(cells[2]) || null,
              diaChi: normalizeCell(cells[3]) || null,
            },
          });
          inserted++;
        } else if (entity === "dai-ly") {
          const tenDaiLy = normalizeCell(cells[1]);
          if (!tenDaiLy || tenDaiLy === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.daiLy.findFirst({ where: { tenDaiLy, deletedAt: null } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.daiLy.create({
            data: {
              maDaiLy: normalizeCell(cells[0]) || null,
              tenDaiLy,
              soDienThoai: normalizeCell(cells[2]) || null,
              diaChi: normalizeCell(cells[3]) || null,
              ghiChu: normalizeCell(cells[4]) || null,
            },
          });
          inserted++;
        } else if (entity === "nha-thau") {
          const tenNhaThau = normalizeCell(cells[1]);
          if (!tenNhaThau || tenNhaThau === "-") {
            skipped++;
            continue;
          }
          const exists = await prisma.nhaThau.findFirst({ where: { tenNhaThau, deletedAt: null } });
          if (exists) {
            skipped++;
            continue;
          }
          await prisma.nhaThau.create({
            data: {
              maNhaThau: normalizeCell(cells[0]) || null,
              tenNhaThau,
              soDienThoai: normalizeCell(cells[2]) || null,
              diaChi: normalizeCell(cells[3]) || null,
              ghiChu: normalizeCell(cells[4]) || null,
            },
          });
          inserted++;
        }
      } catch (rowErr: any) {
        errors.push(`Dòng ${idx + 2}: ${rowErr?.message || "Lỗi dữ liệu"}`);
      }
    }

    return NextResponse.json({
      inserted,
      skipped,
      errors: errors.slice(0, 10),
    });
  } catch (error: any) {
    console.error("Catalog import error:", error);
    return NextResponse.json({ error: "Lỗi xử lý nhập Excel" }, { status: 500 });
  }
}
