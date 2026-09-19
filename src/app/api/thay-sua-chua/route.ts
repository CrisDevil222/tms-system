import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("thay_sua_chua", "xem");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where: any = {};
    if (search) {
      where = {
        OR: [
          { soPhieu: { contains: search } },
{ loaiSuaChua: { contains: search } },
{ noiSuaChua: { contains: search } },
{ tenHangMuc: { contains: search } },
{ ghiChu: { contains: search } }
        ]
      };
    }
    
    const data = await prisma.thaySuaChua.findMany({
      where,
      include: { xe: true, romooc: true },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const isAllowed = await checkPermission("thay_sua_chua", "them");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    
    const data = await prisma.thaySuaChua.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

