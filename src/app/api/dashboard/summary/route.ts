import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { canCurrentUserAccessOverview } from "@/lib/checkPermission";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const allowed = await canCurrentUserAccessOverview();
    if (!allowed) {
      return NextResponse.json(
        { error: "Bạn không có quyền truy cập danh mục Tổng quan." },
        { status: 403 }
      );
    }
    const searchParams = req.nextUrl.searchParams;
    const yearParam = searchParams.get("year");
    const year = yearParam ? parseInt(yearParam) : new Date().getFullYear();
    
    const yearStart = new Date(year, 0, 1);
    const yearEnd = new Date(year + 1, 0, 1);

    const [
      tongSoLoHang,
      soLoHangChuaGanXe,
      soLoHangDangVanChuyen,
      soLoHangHoanTat,
      soXeHoatDong,
      soTaiXeDangLamViec,
      topKhachHangRaw,
      ...soLoHangTheoThang
    ] = await Promise.all([
      // 1. tongSoLoHang
      prisma.loHang.count({
        where: { deletedAt: null, ngayKeoVe: { gte: yearStart, lt: yearEnd } }
      }),
      // 2. soLoHangChuaGanXe
      prisma.loHang.count({
        where: { deletedAt: null, ngayKeoVe: { gte: yearStart, lt: yearEnd }, trangThai: "chua_gan_xe" }
      }),
      // 3. soLoHangDangVanChuyen
      prisma.loHang.count({
        where: { deletedAt: null, ngayKeoVe: { gte: yearStart, lt: yearEnd }, trangThai: "dang_van_chuyen" }
      }),
      // 4. soLoHangHoanTat
      prisma.loHang.count({
        where: { deletedAt: null, ngayKeoVe: { gte: yearStart, lt: yearEnd }, trangThai: "hoan_tat" }
      }),
      // 5. soXeHoatDong (no year filter)
      prisma.xe.count({
        where: { deletedAt: null, trangThai: "hoat_dong" }
      }),
      // 6. soTaiXeDangLamViec (no year filter)
      prisma.taiXe.count({
        where: { deletedAt: null, trangThai: "dang_lam_viec" }
      }),
      // 7. top5KhachHang
      prisma.loHang.groupBy({
        by: ['maKhachHang', 'tenKhachHang'],
        _count: { id: true },
        where: { deletedAt: null, ngayKeoVe: { gte: yearStart, lt: yearEnd }, maKhachHang: { not: null } },
        orderBy: { _count: { id: 'desc' } },
        take: 5
      }),
      // 8-19. soLoHangTheoThang
      ...Array.from({ length: 12 }).map((_, i) => {
        const start = new Date(year, i, 1);
        const end = new Date(year, i + 1, 1);
        return prisma.loHang.count({
          where: { deletedAt: null, ngayKeoVe: { gte: start, lt: end } }
        });
      })
    ]);

    const top5KhachHang = topKhachHangRaw.map(k => ({
      maKhachHang: k.maKhachHang,
      tenKhachHang: k.tenKhachHang,
      count: k._count.id
    }));

    return NextResponse.json({
      data: {
        tongSoLoHang,
        soLoHangChuaGanXe,
        soLoHangDangVanChuyen,
        soLoHangHoanTat,
        soXeHoatDong,
        soTaiXeDangLamViec,
        soLoHangTheoThang,
        top5KhachHang
      }
    });
  } catch (error) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ error: "Lỗi lấy dữ liệu tổng quan" }, { status: 500 });
  }
}

