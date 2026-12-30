import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const resolvedParams = await params;
    const body = await req.json();
    const data = await prisma.nhaThau.update({
      where: { id: parseInt(resolvedParams.id) },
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
    return NextResponse.json({ error: "Lỗi cập nhật bản ghi" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const resolvedParams = await params;
    await prisma.nhaThau.delete({
      where: { id: parseInt(resolvedParams.id) },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa bản ghi" }, { status: 500 });
  }
}
