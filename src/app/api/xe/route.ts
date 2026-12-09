import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where: any = { deletedAt: null };
    
    if (search) {
      where = {
        deletedAt: null,
        OR: [
          { bienSoXe: { contains: search, mode: "insensitive" } },
          { loaiXe: { contains: search, mode: "insensitive" } }
        ]
      };
    }
    
    const data = await prisma.xe.findMany({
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
    const body = await req.json();
    
    const existing = await prisma.xe.findUnique({
      where: { bienSoXe: body.bienSoXe }
    });
    if (existing) {
      return NextResponse.json({ error: "bienSoXe đã tồn tại" }, { status: 400 });
    }
    
    const data = await prisma.xe.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

