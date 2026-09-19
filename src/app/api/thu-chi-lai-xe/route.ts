import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const hasPermission = await checkPermission("thu_chi_lai_xe", "xem");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      OR: [
        { noiDung: { contains: search } },
        { taiXe: { hoTen: { contains: search } } },
      ],
    };

    const [items, total] = await Promise.all([
      prisma.thuChiLaiXe.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "desc" },
        include: { taiXe: true }
      }),
      prisma.thuChiLaiXe.count({ where }),
    ]);

    return NextResponse.json({ items, total, page, limit });
  } catch (error) {
    console.error("Lỗi lấy danh sách thu chi lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const hasPermission = await checkPermission("thu_chi_lai_xe", "them");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const data = await request.json();
    const item = await prisma.thuChiLaiXe.create({
      data: {
        taiXeId: data.taiXeId,
        loai: data.loai,
        soTien: data.soTien,
        ngay: new Date(data.ngay),
        noiDung: data.noiDung,
        ghiChu: data.ghiChu,
      }
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Lỗi thêm thu chi lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

