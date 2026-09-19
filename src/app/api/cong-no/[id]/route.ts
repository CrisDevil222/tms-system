import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("cong_no", "sua");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    const data = await request.json();
    
    const updateData: any = { ...data };
    if (data.ngayPhatSinh) updateData.ngayPhatSinh = new Date(data.ngayPhatSinh);
    if (data.hanThanhToan) updateData.hanThanhToan = new Date(data.hanThanhToan);
    
    const item = await prisma.congNo.update({
      where: { id: parseInt(id) },
      data: updateData,
    });
    return NextResponse.json(item);
  } catch (error) {
    console.error("Lỗi cập nhật công nợ:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("cong_no", "xoa");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    await prisma.congNo.update({
      where: { id: parseInt(id) },
      data: { deletedAt: new Date() }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Lỗi xóa công nợ:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
