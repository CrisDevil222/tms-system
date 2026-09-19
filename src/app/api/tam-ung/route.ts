import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const hasPermission = await checkPermission("tam_ung", "xem");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      OR: [
        { lyDo: { contains: search } },
        { tenNguoiNhan: { contains: search } },
      ],
    };

    const [items, total] = await Promise.all([
      prisma.tamUng.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "desc" },
        include: { taiXe: true }
      }),
      prisma.tamUng.count({ where }),
    ]);

    return NextResponse.json({ items, total, page, limit });
  } catch (error) {
    console.error("Lỗi lấy danh sách tạm ứng:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const hasPermission = await checkPermission("tam_ung", "them");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const data = await request.json();
    const item = await prisma.tamUng.create({
      data: {
        doiTuong: data.doiTuong,
        taiXeId: data.taiXeId,
        tenNguoiNhan: data.tenNguoiNhan,
        ngayTamUng: new Date(data.ngayTamUng),
        soTien: data.soTien,
        lyDo: data.lyDo,
        trangThai: data.trangThai || "chua_hoan_ung",
        soTienDaHoan: data.soTienDaHoan || 0,
        ngayHoanUng: data.ngayHoanUng ? new Date(data.ngayHoanUng) : null,
        ghiChu: data.ghiChu,
      }
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Lỗi thêm tạm ứng:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

