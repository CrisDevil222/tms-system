import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const hasPerm = (await checkPermission("romooc", "xem")) || (await checkPermission("dieu_xe", "xem"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where = {};
    
    if (search) {
      where = {
        OR: [
          { bienSoRoMooc: { contains: search, mode: "insensitive" } },
          { loaiRoMooc: { contains: search, mode: "insensitive" } }
        ]
      };
    }
    
    const data = await prisma.roMooc.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    
    
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const processedData = data.map((item: any) => ({
      ...item,
      canhBaoDangKiem: item.thoiHanDangKiem ? new Date(item.thoiHanDangKiem) <= thirtyDaysFromNow : false
    }));
    return NextResponse.json({ data: processedData });

    
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const hasPerm = await checkPermission("romooc", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const body = await req.json();
    
    const existing = await prisma.roMooc.findUnique({
      where: { bienSoRoMooc: body.bienSoRoMooc }
    });
    if (existing) {
      return NextResponse.json({ error: "bienSoRoMooc đã tồn tại" }, { status: 400 });
    }
    
    const data = await prisma.roMooc.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

