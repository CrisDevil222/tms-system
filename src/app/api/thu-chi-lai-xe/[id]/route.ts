import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("thu_chi_lai_xe", "sua");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    const data = await request.json();
    
    const updateData: any = { ...data };
    if (data.ngay) updateData.ngay = new Date(data.ngay);
    
    const item = await prisma.thuChiLaiXe.update({
      where: { id: parseInt(id) },
      data: updateData,
    });
    return NextResponse.json(item);
  } catch (error) {
    console.error("Lỗi cập nhật thu chi lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const hasPermission = await checkPermission("thu_chi_lai_xe", "xoa");
    if (!hasPermission) return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

    const { id } = await context.params;
    await prisma.thuChiLaiXe.update({
      where: { id: parseInt(id) },
      data: { deletedAt: new Date() }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Lỗi xóa thu chi lái xe:", error);
    return NextResponse.json({ error: "Lỗi server" }, { status: 500 });
  }
}
