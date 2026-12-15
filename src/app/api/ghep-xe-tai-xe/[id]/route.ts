import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const hasPerm = await checkPermission("dieu_xe", "sua");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { id } = await params;
    const parsedId = parseInt(id, 10);
    if (Number.isNaN(parsedId)) {
      return NextResponse.json({ error: "ID bản ghi không hợp lệ" }, { status: 400 });
    }
    const body = await req.json();
    const parsedRomoocId = body.romoocId ? parseInt(String(body.romoocId), 10) : null;
    const parsedTaiXeId = body.taiXeId ? parseInt(String(body.taiXeId), 10) : null;
    const updateData: any = {
      romoocId: parsedRomoocId && !Number.isNaN(parsedRomoocId) ? parsedRomoocId : null,
      taiXeId: parsedTaiXeId && !Number.isNaN(parsedTaiXeId) ? parsedTaiXeId : null,
      ghiChu: body.ghiChu || null,
    };
    if (body.xeId !== undefined && body.xeId !== null && body.xeId !== "") {
      const parsedXeId = parseInt(String(body.xeId), 10);
      if (!Number.isNaN(parsedXeId)) {
        updateData.xeId = parsedXeId;
      }
    }
    const data = await prisma.ghepXeTaiXe.update({
      where: { id: parsedId },
      data: updateData,
    });
    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("PATCH /api/ghep-xe-tai-xe/[id] error:", error);
    return NextResponse.json({ error: error?.message || "Lỗi cập nhật CSDL" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
