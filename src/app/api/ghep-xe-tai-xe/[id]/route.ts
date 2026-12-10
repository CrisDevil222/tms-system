import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const hasPerm = await checkPermission("dieu_xe", "sua");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { id } = await params;
    const body = await req.json();
    const data = await prisma.ghepXeTaiXe.update({
      where: { id: parseInt(id) },
      data: {
        romoocId: body.romoocId ? parseInt(body.romoocId) : null,
        taiXeId: body.taiXeId ? parseInt(body.taiXeId) : null,
        ghiChu: body.ghiChu || null,
      }
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật CSDL" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const hasPerm = await checkPermission("dieu_xe", "xoa");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { id } = await params;
    await prisma.ghepXeTaiXe.delete({
      where: { id: parseInt(id) }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa bản ghi" }, { status: 500 });
  }
}
