import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const hasPerm = await checkPermission("khach_hang", "sua");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const resolvedParams = await params;
    const body = await req.json();
    if (body.maKhachHang) { body.maKhachHang = body.maKhachHang.toUpperCase(); }
    if (body.tenKhachHang) { body.tenKhachHang = String(body.tenKhachHang).toUpperCase(); }
    const data = await prisma.khachHang.update({
      where: { id: parseInt(resolvedParams.id) },
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật bản ghi" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const hasPerm = await checkPermission("khach_hang", "xoa");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const resolvedParams = await params;
    await prisma.khachHang.delete({
      where: { id: parseInt(resolvedParams.id) }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa bản ghi" }, { status: 500 });
  }
}
