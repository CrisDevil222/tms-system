import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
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

