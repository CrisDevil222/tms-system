import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isAllowed = await checkPermission("dinh_muc_dau", "sua");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt((await params).id, 10);
    const body = await req.json();

    const data = await prisma.dinhMucDau.update({
      where: { id },
      data: body
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isAllowed = await checkPermission("dinh_muc_dau", "xoa");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt((await params).id, 10);

    await prisma.dinhMucDau.update({ where: { id }, data: { deletedAt: new Date() } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa" }, { status: 500 });
  }
}
