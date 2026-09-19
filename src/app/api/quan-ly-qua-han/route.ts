import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("quan_ly_qua_han", "xem");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // 1. Vật tư hết hàng (số lượng tồn <= 0)
    const vatTuHetHang = await prisma.vatTuPhuTung.findMany({
      where: { soLuongTon: { lte: 0 } },
      orderBy: { maVatTu: 'asc' }
    });

    // 2. GPLX sắp hết hạn (<= 30 ngày) hoặc đã hết hạn
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 30);

    const taiXeQuaHan = await prisma.taiXe.findMany({
      where: {
        ngayHetHanGPLX: {
          lte: futureDate
        },
        trangThai: "dang_lam_viec"
      },
      orderBy: { ngayHetHanGPLX: 'asc' }
    });

    return NextResponse.json({
      data: {
        vatTuHetHang,
        taiXeQuaHan
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

