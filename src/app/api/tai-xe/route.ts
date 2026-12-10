import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const hasPerm = (await checkPermission("tai_xe", "xem")) || (await checkPermission("dieu_xe", "xem"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where = {};
    
    if (search) {
      where = {
        OR: [
          { hoTen: { contains: search } },
          { soDienThoai: { contains: search } },
          { soCCCD: { contains: search } }
        ]
      };
    }
    
    const data = await prisma.taiXe.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const processedData = data.map((item: any) => ({
      ...item,
      canhBaoGPLX: item.ngayHetHanGPLX ? new Date(item.ngayHetHanGPLX) <= thirtyDaysFromNow : false,
      canhBaoHopDong: item.ngayHetHanHopDong ? new Date(item.ngayHetHanHopDong) <= thirtyDaysFromNow : false
    }));
    return NextResponse.json({ data: processedData });
    
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const hasPerm = await checkPermission("tai_xe", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const body = await req.json();
    
    const data = await prisma.taiXe.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

