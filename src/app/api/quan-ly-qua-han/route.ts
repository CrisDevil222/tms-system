import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("quan_ly_qua_han", "xem");
    const isDashboardAllowed = await checkPermission("tai_xe", "xem") || await checkPermission("xe", "xem") || await checkPermission("ro_mooc", "xem") || await checkPermission("vat_tu_phu_tung", "xem") || await checkPermission("khach_hang", "xem");
    
    if (!isAllowed && !isDashboardAllowed) {
       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const vatTuHetHang = await prisma.vatTuPhuTung.findMany({
      where: { soLuongTon: { lte: 0 } },
      orderBy: { maVatTu: 'asc' }
    });

    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 30);

    const taiXeQuaHan = await prisma.taiXe.findMany({
      where: {
        ngayHetHanGPLX: { lte: futureDate },
        trangThai: "dang_lam_viec"
      },
      orderBy: { ngayHetHanGPLX: 'asc' }
    });

    const hopDongQuaHan = await prisma.taiXe.findMany({
      where: {
        ngayHetHanHopDong: { lte: futureDate },
        trangThai: "dang_lam_viec"
      },
      orderBy: { ngayHetHanHopDong: 'asc' }
    });

    const xeQuaHan = await prisma.xe.findMany({
      where: {
        thoiHanDangKiem: { lte: futureDate },
        trangThai: "hoat_dong"
      }
    });

    const romoocQuaHan = await prisma.roMooc.findMany({
      where: {
        thoiHanDangKiem: { lte: futureDate },
        trangThai: "hoat_dong"
      }
    });

    const dangKiemQuaHan = [
      ...xeQuaHan.map(x => ({ ...x, loai: 'Xe' })),
      ...romoocQuaHan.map(r => ({ ...r, loai: 'Rơ-mooc' }))
    ].sort((a, b) => {
      if (!a.thoiHanDangKiem) return 1;
      if (!b.thoiHanDangKiem) return -1;
      return new Date(a.thoiHanDangKiem).getTime() - new Date(b.thoiHanDangKiem).getTime();
    });

    const hopDongKinhTeKhachHangQuaHan = await prisma.khachHang.findMany({
      where: {
        ngayHetHanHopDongKinhTe: { lte: futureDate }
      },
      orderBy: { ngayHetHanHopDongKinhTe: 'asc' }
    });

    return NextResponse.json({
      data: {
        vatTuHetHang,
        taiXeQuaHan,
        hopDongQuaHan,
        dangKiemQuaHan,
        hopDongKinhTeKhachHangQuaHan
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}
