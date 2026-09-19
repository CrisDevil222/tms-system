import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("luong_lai_xe", "sua");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    const data = await request.json();
    
    const updateData: any = { ...data };
    if (data.ngayThanhToan) updateData.ngayThanhToan = new Date(data.ngayThanhToan);
    
    const item = await prisma.luongLaiXe.update({
      where: { id: parseInt(id) },
      data: updateData,
    });
    return NextResponse.json(item);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: "Tháng lương của tài xế này đã tồn tại" }, { status: 400 });
    }
    console.error("Lỗi cập nhật lương lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("luong_lai_xe", "xoa");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    await prisma.luongLaiXe.delete({
      where: { id: parseInt(id) }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Lỗi xóa lương lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
