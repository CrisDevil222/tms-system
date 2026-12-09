import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";

    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { tenNhaThau: { contains: search, mode: "insensitive" } },
        { maNhaThau: { contains: search, mode: "insensitive" } },
      ];
    }

    const data = await prisma.nhaThau.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = await prisma.nhaThau.create({
      data: {
        tenNhaThau: body.tenNhaThau,
        maNhaThau: body.maNhaThau || null,
        soDienThoai: body.soDienThoai || null,
        diaChi: body.diaChi || null,
        ghiChu: body.ghiChu || null,
      },
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}
