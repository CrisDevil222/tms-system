import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("tam_ung", "sua");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    const data = await request.json();
    
    const updateData: any = { ...data };
    if (data.ngayTamUng) updateData.ngayTamUng = new Date(data.ngayTamUng);
    if (data.ngayHoanUng) updateData.ngayHoanUng = new Date(data.ngayHoanUng);
    
    const item = await prisma.tamUng.update({
      where: { id: parseInt(id) },
      data: updateData,
    });
    return NextResponse.json(item);
  } catch (error) {
    console.error("Lỗi cập nhật tạm ứng:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("tam_ung", "xoa");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    await prisma.tamUng.update({
      where: { id: parseInt(id) },
      data: { deletedAt: new Date() }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Lỗi xóa tạm ứng:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
