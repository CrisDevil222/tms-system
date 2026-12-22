import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";

    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { tenDaiLy: { contains: search, mode: "insensitive" } },
        { maDaiLy: { contains: search, mode: "insensitive" } },
      ];
    }

    const data = await prisma.daiLy.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const sortedData = [...data].sort((a, b) => {
      const aName = (a.tenDaiLy || "").trim();
      const bName = (b.tenDaiLy || "").trim();
      if (aName === "-" && bName !== "-") return -1;
      if (bName === "-" && aName !== "-") return 1;
      return aName.localeCompare(bName, "vi", { sensitivity: "base" });
    });

    return NextResponse.json({ data: sortedData });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const body = await req.json();
    const data = await prisma.daiLy.create({
      data: {
        tenDaiLy: body.tenDaiLy,
        maDaiLy: body.maDaiLy || null,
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
