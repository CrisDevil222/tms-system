import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    // Default fetch all or search by bien so
    const data = await prisma.ghepXeTaiXe.findMany({
      include: {
        xe: true,
        romooc: true,
        taiXe: true
      },
      orderBy: { updatedAt: 'desc' }
    });

    if (search) {
       // local filtering for simplicity if needed, but not required
       // just return all
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // upsert by xeId
    const data = await prisma.ghepXeTaiXe.upsert({
      where: { xeId: parseInt(body.xeId) },
      update: {
        romoocId: body.romoocId ? parseInt(body.romoocId) : null,
        taiXeId: body.taiXeId ? parseInt(body.taiXeId) : null,
        ghiChu: body.ghiChu || null,
      },
      create: {
        xeId: parseInt(body.xeId),
        romoocId: body.romoocId ? parseInt(body.romoocId) : null,
        taiXeId: body.taiXeId ? parseInt(body.taiXeId) : null,
        ghiChu: body.ghiChu || null,
      }
    });
    return NextResponse.json({ data });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}
