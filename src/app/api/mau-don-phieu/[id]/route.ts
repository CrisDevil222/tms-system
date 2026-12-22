import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    const body = await req.json();
    
    // Get current template to increment version
    const current = await prisma.mauDonPhieu.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ error: "Không tìm thấy mẫu" }, { status: 404 });
    }

    const nextVersion = current.currentVersion + 1;

    const updatedTemplate = await prisma.mauDonPhieu.update({
      where: { id },
      data: {
        tenMau: body.tenMau,
        loaiMau: body.loaiMau,
        trangThaiKichHoat: body.trangThaiKichHoat,
        currentVersion: nextVersion,
        versions: {
          create: {
            version: nextVersion,
            noiDungTemplate: body.noiDungTemplate,
            danhSachBienDongDuoc: body.danhSachBienDongDuoc
          }
        }
      },
      include: { versions: true }
    });

    return NextResponse.json({ data: updatedTemplate, message: "Cập nhật mẫu đơn thành công" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật mẫu đơn" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    
    const deletedTemplate = await prisma.mauDonPhieu.update({
      where: { id },
      data: { deletedAt: new Date(), trangThaiKichHoat: false }
    });

    return NextResponse.json({ data: deletedTemplate, message: "Đã xóa mẫu đơn" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa mẫu đơn" }, { status: 500 });
  }
}
