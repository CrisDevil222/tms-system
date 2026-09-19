import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const chucNangs = await prisma.chucNang.findMany({
      orderBy: [
        { nhom: 'asc' },
        { thuTu: 'asc' }
      ]
    });
    return NextResponse.json(chucNangs);
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy danh sách chức năng" }, { status: 500 });
  }
}

