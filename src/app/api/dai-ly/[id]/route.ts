import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const resolvedParams = await params;
    const body = await req.json();
    const data = await prisma.daiLy.update({
      where: { id: parseInt(resolvedParams.id) },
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
    return NextResponse.json({ error: "Lỗi cập nhật bản ghi" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const resolvedParams = await params;
    await prisma.daiLy.delete({
      where: { id: parseInt(resolvedParams.id) },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa bản ghi" }, { status: 500 });
  }
}
