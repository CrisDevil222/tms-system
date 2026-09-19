import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("xuat_kho", "xem");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where: any = {};
    if (search) {
      where = {
        OR: [
          { nguoiNhan: { contains: search } },
{ lyDoXuat: { contains: search } },
{ ghiChu: { contains: search } }
        ]
      };
    }
    
    const data = await prisma.xuatKho.findMany({
      where,
      include: { vatTu: true, xe: true },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const isAllowed = await checkPermission("xuat_kho", "them");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    
    // Bắt đầu transaction để xuất kho và trừ tồn kho
    const data = await prisma.$transaction(async (tx) => {
      // 1. Kiểm tra tồn kho
      const vatTu = await tx.vatTuPhuTung.findUnique({ where: { id: body.vatTuId } });
      if (!vatTu || vatTu.soLuongTon < body.soLuong) {
        throw new Error("Không đủ tồn kho");
      }
      
      // 2. Tạo phiếu xuất
      const phieu = await tx.xuatKho.create({
        data: body
      });
      
      // 3. Trừ tồn kho
      await tx.vatTuPhuTung.update({
        where: { id: body.vatTuId },
        data: { soLuongTon: vatTu.soLuongTon - body.soLuong }
      });
      
      return phieu;
    });
    
    return NextResponse.json({ data });
  } catch (error: any) {
    if (error.message === "Không đủ tồn kho") {
      return NextResponse.json({ error: "Không đủ tồn kho" }, { status: 400 });
    }
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

