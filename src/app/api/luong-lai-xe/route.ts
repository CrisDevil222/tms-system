import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const hasPermission = await checkPermission("luong_lai_xe", "xem");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const where = {
      OR: [
        { thangLuong: { contains: search } },
        { taiXe: { hoTen: { contains: search } } },
      ],
    };

    const [items, total] = await Promise.all([
      prisma.luongLaiXe.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "desc" },
        include: { taiXe: true }
      }),
      prisma.luongLaiXe.count({ where }),
    ]);

    return NextResponse.json({ items, total, page, limit });
  } catch (error) {
    console.error("Lỗi lấy danh sách lương lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const hasPermission = await checkPermission("luong_lai_xe", "them");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const data = await request.json();
    
    if (data.tinhTuThuChi && data.taiXeId && data.thangLuong) {
      // Tính tự động từ bảng ThuChiLaiXe
      const [month, year] = data.thangLuong.split('-');
      
      const firstDay = new Date(parseInt(year), parseInt(month) - 1, 1);
      const lastDay = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);

      const [totalThuAgg, totalChiAgg] = await Promise.all([
        prisma.thuChiLaiXe.aggregate({
          where: {
            taiXeId: data.taiXeId,
            loai: 'thu',
            deletedAt: null,
            ngay: { gte: firstDay, lte: lastDay }
          },
          _sum: { soTien: true }
        }),
        prisma.thuChiLaiXe.aggregate({
          where: {
            taiXeId: data.taiXeId,
            loai: 'chi',
            deletedAt: null,
            ngay: { gte: firstDay, lte: lastDay }
          },
          _sum: { soTien: true }
        })
      ]);

      const tongThu = totalThuAgg._sum.soTien || 0;
      const tongChi = totalChiAgg._sum.soTien || 0;
      const luongCoBan = data.luongCoBan || 0;
      const tamUngTruLuong = data.tamUngTruLuong || 0;
      const thucLinh = luongCoBan + tongThu - tongChi - tamUngTruLuong;

      return NextResponse.json({ tongThu, tongChi, thucLinh });
    }

    const item = await prisma.luongLaiXe.create({
      data: {
        taiXeId: data.taiXeId,
        thangLuong: data.thangLuong,
        luongCoBan: data.luongCoBan || 0,
        tongThu: data.tongThu || 0,
        tongChi: data.tongChi || 0,
        tamUngTruLuong: data.tamUngTruLuong || 0,
        thucLinh: data.thucLinh || 0,
        ngayThanhToan: data.ngayThanhToan ? new Date(data.ngayThanhToan) : null,
        trangThai: data.trangThai || "chua_thanh_toan",
        ghiChu: data.ghiChu,
      }
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: "Tháng lương của tài xế này đã tồn tại" }, { status: 400 });
    }
    console.error("Lỗi thêm lương lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

