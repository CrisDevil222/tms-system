import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const hasPermission = await checkPermission("cong_no", "xem");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      OR: [
        { ghiChu: { contains: search } },
        { khachHang: { tenKhachHang: { contains: search } } },
      ],
    };

    const [items, total] = await Promise.all([
      prisma.congNo.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "desc" },
        include: { khachHang: true }
      }),
      prisma.congNo.count({ where }),
    ]);

    return NextResponse.json({ items, total, page, limit });
  } catch (error) {
    console.error("Lỗi lấy danh sách công nợ:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const hasPermission = await checkPermission("cong_no", "them");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const data = await request.json();
    const item = await prisma.congNo.create({
      data: {
        khachHangId: data.khachHangId,
        loaiCongNo: data.loaiCongNo,
        soTien: data.soTien,
        soTienDaThanhToan: data.soTienDaThanhToan || 0,
        ngayPhatSinh: new Date(data.ngayPhatSinh),
        hanThanhToan: data.hanThanhToan ? new Date(data.hanThanhToan) : null,
        trangThai: data.trangThai || "chua_thanh_toan",
        ghiChu: data.ghiChu,
      }
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Lỗi thêm công nợ:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

