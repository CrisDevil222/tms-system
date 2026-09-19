import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { hoTen } = await req.json();
    if (!hoTen) return NextResponse.json({ error: "Thiếu thông tin họ tên" }, { status: 400 });

    const user = await prisma.user.update({
      where: { id: parseInt(session.user.id as string) },
      data: { hoTen }
    });

    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật profile" }, { status: 500 });
  }
}

